package app.lampan.player

import android.content.Context
import android.opengl.GLES20
import androidx.media3.common.C
import androidx.media3.common.MimeTypes
import androidx.media3.common.VideoFrameProcessingException
import androidx.media3.common.util.GlProgram
import androidx.media3.common.util.GlUtil
import androidx.media3.common.util.Size
import androidx.media3.effect.BaseGlShaderProgram
import androidx.media3.effect.GlEffect
import androidx.media3.effect.GlShaderProgram

/**
 * Picture Enhance: one small GPU pass over every picture of an SDR film up to Full HD (Media3 video effects).
 * It smooths 8-bit banding and dark blocks (debanding + a tiny dither), restores edges (contrast adaptive
 * sharpening, kept inside each pixel's neighbours so there are no halos, and never on flat areas, so grain and
 * noise aren't sharpened), and on High lifts mid-tone contrast and dull colours a little.
 *
 * Only used where it can't hurt: 4K, HDR, Dolby Vision, protected (DRM) films and pictures decoded by FFmpeg go
 * straight to the screen as before. Off = the effects path is not set up at all.
 */
object Enhance {
    const val OFF = 0; const val LOW = 1; const val HIGH = 2

    fun name(level: Int, ru: Boolean) = when (level) {
        LOW -> if (ru) "Низкое" else "Low"
        HIGH -> if (ru) "Высокое" else "High"
        else -> if (ru) "Выкл." else "Off"
    }

    /** Why this picture is left alone; null = it can be enhanced. [transfer]: C.COLOR_TRANSFER_*, -1 unknown. */
    fun refuse(mime: String?, codecs: String?, width: Int, height: Int, transfer: Int, drm: Boolean, tvDecoder: Boolean): String? {
        val cs = codecs.orEmpty().lowercase()
        return when {
            drm -> "protected (DRM)"
            !tvDecoder -> "not the TV's decoder"
            mime == MimeTypes.VIDEO_DOLBY_VISION || listOf("dvhe", "dvh1", "dvav", "dva1").any { cs.startsWith(it) } -> "Dolby Vision"
            transfer == C.COLOR_TRANSFER_ST2084 || transfer == C.COLOR_TRANSFER_HLG -> "HDR"
            // 10-bit HEVC with no colour note may well be HDR: leave it
            transfer <= 0 && (cs.startsWith("hvc1.2") || cs.startsWith("hev1.2")) -> "10-bit, maybe HDR"
            width <= 0 || height <= 0 -> "size unknown"
            maxOf(width, height) > 1920 || minOf(width, height) > 1088 -> "bigger than Full HD"
            else -> null
        }
    }

    /** The kind of picture the speed guard learns about: lines and 30 or 60 pictures a second ("1080p60"). */
    fun kind(width: Int, height: Int, fps: Float): String {
        val lines = listOf(480, 576, 720, 1080).firstOrNull { minOf(width, height) <= it + 8 } ?: 1080
        return "${lines}p" + if (fps > 32f) "60" else "30"
    }

    /** Shader settings per level: sharpening, deband threshold (0..1), deband radius (px), contrast/colour, dither. */
    class Look(val sharp: Float, val thr: Float, val rad: Float, val pop: Float, val dither: Float)
    fun look(level: Int) = when (level) {
        LOW -> Look(.35f, 2f / 255, 10f, 0f, 1f / 255)
        HIGH -> Look(.6f, 3f / 255, 14f, .1f, 1f / 255)
        else -> Look(0f, 0f, 0f, 0f, 0f)
    }

    class Effect(private val level: () -> Int) : GlEffect {
        override fun toGlShaderProgram(context: Context, useHdr: Boolean): GlShaderProgram = Program(level, useHdr)
    }

    // pictures this pass may have ready ahead of the screen (absorbs a slow frame now and then)
    private const val POOL = 4

    private class Program(private val level: () -> Int, hdr: Boolean) : BaseGlShaderProgram(hdr, POOL) {
        private val high: GlProgram = make("#define HIGH\n"); private val low: GlProgram = make(""); private val copy: GlProgram = make("#define COPY\n")
        private var px = floatArrayOf(0f, 0f)

        private fun make(head: String) = try {
            GlProgram(head + VERTEX, head + FRAGMENT).apply { setBufferAttribute("aPos", GlUtil.getNormalizedCoordinateBounds(), GlUtil.HOMOGENEOUS_COORDINATE_VECTOR_SIZE) }
        } catch (e: GlUtil.GlException) { throw VideoFrameProcessingException(e) }

        override fun configure(inputWidth: Int, inputHeight: Int): Size { px = floatArrayOf(1f / inputWidth, 1f / inputHeight); return Size(inputWidth, inputHeight) }

        override fun drawFrame(inputTexId: Int, presentationTimeUs: Long) {
            try {
                val l = level(); val k = look(l)
                val g = when (l) { HIGH -> high; LOW -> low; else -> copy }
                g.use()
                g.setSamplerTexIdUniform("uTex", inputTexId, 0)
                if (g !== copy) {
                    g.setFloatsUniform("uPx", px)
                    // the deband samples' offset in pixels: diagonal, so horizontal and vertical bands are both crossed
                    g.setFloatsUniform("uDir", floatArrayOf(k.rad * .8f, k.rad * .6f))
                    g.setFloatUniform("uSharp", k.sharp); g.setFloatUniform("uThr", k.thr); g.setFloatUniform("uDither", k.dither)
                    if (g === high) g.setFloatUniform("uPop", k.pop)
                }
                g.bindAttributesAndUniforms()
                GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
                GlUtil.checkGlError()
            } catch (e: GlUtil.GlException) { throw VideoFrameProcessingException(e, presentationTimeUs) }
        }

        override fun release() {
            super.release()
            try { high.delete(); low.delete(); copy.delete() } catch (e: GlUtil.GlException) { throw VideoFrameProcessingException(e) }
        }
    }

    // Built for small TV GPUs (Chromecast with Google TV: Mali-G31, 2 cores). Measured there at 1080p60: a pass with
    // 9 reads and full maths gave 10-12 fps; a plain copy pass keeps 60. So: every read position is worked out per
    // corner here (plain reads the GPU fetches ahead), bilinear reads that average 4 pixels each, and little maths.
    private const val VERTEX = """
attribute vec4 aPos;
varying highp vec2 vTex;
#ifndef COPY
uniform highp vec2 uPx;
uniform highp vec2 uDir;
varying highp vec4 vBlur;
varying highp vec4 vAB;
#ifdef HIGH
varying highp vec4 vCD;
#endif
#endif
void main() {
  gl_Position = aPos;
  highp vec2 t = aPos.xy * 0.5 + 0.5;
  vTex = t;
#ifndef COPY
  // half a pixel off on both axes: each bilinear read is the average of 4 pixels around this one
  highp vec2 h = uPx * 0.5;
  vBlur = vec4(t + h, t - h);
  highp vec2 d = uDir * uPx;
  vAB = vec4(t + d, t - d);
#ifdef HIGH
  highp vec2 q = vec2(-uDir.y, uDir.x) * uPx;
  vCD = vec4(t + q, t - q);
#endif
#endif
}
"""

    // GLSL ES 1.00 (OpenGL ES 2.0 and up), one pass: Copy 1 read, Low 5, High 7; colour maths in 16 bits (mediump)
    private const val FRAGMENT = """
precision mediump float;
uniform sampler2D uTex;
varying highp vec2 vTex;
#ifdef COPY
void main() { gl_FragColor = texture2D(uTex, vTex); }
#else
uniform float uSharp;
uniform float uThr;
uniform float uDither;
varying highp vec4 vBlur;
varying highp vec4 vAB;
#ifdef HIGH
uniform float uPop;
varying highp vec4 vCD;
#endif
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

void main() {
  vec3 c = texture2D(uTex, vTex).rgb;
  vec3 blur = (texture2D(uTex, vBlur.xy).rgb + texture2D(uTex, vBlur.zw).rgb) * 0.5;
  vec3 t1 = texture2D(uTex, vAB.xy).rgb;
  vec3 t2 = texture2D(uTex, vAB.zw).rgb;

  // adaptive sharpening: fine detail is lifted, a strong edge hardly at all (the soft limit), so no white halos
  vec3 hi = c - blur;
  vec3 sharp = c + uSharp * 1.6 * hi / (1.0 + 14.0 * abs(hi));

  // debanding: where the far samples all differ from this pixel by less than the threshold, the area is a smooth
  // gradient that 8 bits cut into bands, so it gets their average (and no sharpening, so grain isn't lifted)
#ifdef HIGH
  vec3 t3 = texture2D(uTex, vCD.xy).rgb;
  vec3 t4 = texture2D(uTex, vCD.zw).rgb;
  vec3 avg = (t1 + t2 + t3 + t4) * 0.25;
  vec3 dif = max(max(abs(t1 - c), abs(t2 - c)), max(abs(t3 - c), abs(t4 - c)));
#else
  vec3 avg = (t1 + t2) * 0.5;
  vec3 dif = max(abs(t1 - c), abs(t2 - c));
#endif
  float m = max(dif.r, max(dif.g, dif.b));
  float y = dot(c, LUMA);
  // dark scenes band and block most: a little more room there
  float thr = uThr * (1.8 - 0.8 * clamp((y - 0.05) * 5.0, 0.0, 1.0));
  vec3 col = mix(sharp, avg, clamp(2.0 - 2.0 * m / thr, 0.0, 1.0));

#ifdef HIGH
  // contrast and colour: a gentle S-curve on brightness (black and white stay where they are) and more colour
  // only for dull colours, so skin and already strong colours are left nearly alone
  float l = dot(col, LUMA);
  float l2 = mix(l, l * l * (3.0 - 2.0 * l), uPop);
  col += l2 - l;
  float sat = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
  col = mix(vec3(l2), col, 1.0 + uPop * 1.2 * (1.0 - sat));
#endif

  // triangular dither of one 8-bit step (two interleaved-gradient noises), so smoothed gradients don't band again
  highp vec2 f = gl_FragCoord.xy;
  highp float n1 = fract(52.9829189 * fract(dot(f, vec2(0.06711056, 0.00583715))));
  highp float n2 = fract(52.9829189 * fract(dot(f + 5.588238, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(clamp(col + (n1 - n2) * uDither, 0.0, 1.0), 1.0);
}
#endif
"""
}
