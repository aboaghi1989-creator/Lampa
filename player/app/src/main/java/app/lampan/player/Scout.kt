package app.lampan.player

import android.content.Context
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.media.Image
import android.media.ImageReader
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.util.Log
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DataSource
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.SeekParameters
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector
import io.github.anilbeesetti.nextlib.media3ext.ffdecoder.NextRenderersFactory
import kotlin.math.pow

/**
 * The small pictures of the skipping strip: a second, silent player on the source's smallest version, decoded by the
 * processor. Reading them back from the film itself holds the whole remote for seconds in 4K, so the film is left alone.
 */
@androidx.annotation.OptIn(UnstableApi::class)
class Scout(private val c: Context, private val net: DataSource.Factory, private val item: MediaItem, private val got: (Int, Bitmap) -> Unit) {
    private val h = Handler(Looper.getMainLooper())
    private val work = HandlerThread("scout").apply { start() }
    private val wh = Handler(work.looper)
    private var p: ExoPlayer? = null
    private var reader: ImageReader? = null
    private var queue: List<Int> = emptyList()
    private var now = -1
    @Volatile private var hdr = false
    private var some = false
    private val missed = HashSet<Int>()
    var dead = false; private set

    /** Pictures for these places (tens of seconds), the most wanted first. */
    fun want(l: List<Int>) { if (dead) return; queue = l.filter { it !in missed }; if (now < 0) next() }

    private fun next() {
        h.removeCallbacks(late)
        now = queue.firstOrNull() ?: -1
        if (now < 0 || dead) return
        queue = queue.drop(1)
        h.postDelayed(late, 6000)
        val pl = p ?: open()
        pl.seekTo(now * 10_000L)
    }
    private val late = Runnable { missed += now; next() }

    private fun open(): ExoPlayer {
        val r = ImageReader.newInstance(640, 360, PixelFormat.RGBA_8888, 3).also { reader = it }
        r.setOnImageAvailableListener({ x ->
            val b = runCatching { x.acquireLatestImage()?.use(::small) }.onFailure { Log.i(TAG, "small picture: ${it.javaClass.simpleName}") }.getOrNull()
            h.post { if (!dead && now >= 0) { if (b != null) { some = true; got(now, b) } else missed += now; if (!some && missed.size > 4) release() else next() } }
        }, wh)
        val select = DefaultTrackSelector(c).apply {
            setParameters(buildUponParameters().setForceLowestBitrate(true).setTrackTypeDisabled(C.TRACK_TYPE_AUDIO, true).setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true))
        }
        // the TV's own decoder belongs to the film; FFmpeg also reads the 10-bit HDR files Android's software one can't
        val renderers = NextRenderersFactory(c).setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER).setMediaCodecSelector(MediaCodecSelector { mime, secure, tunnel ->
            MediaCodecSelector.DEFAULT.getDecoderInfos(mime, secure, tunnel).filter { it.softwareOnly }
        })
        return ExoPlayer.Builder(c, renderers).setTrackSelector(select).setMediaSourceFactory(DefaultMediaSourceFactory(net))
            .setLoadControl(DefaultLoadControl.Builder().setBufferDurationsMs(1000, 1500, 100, 100).setTargetBufferBytes(6 * 1024 * 1024).build())
            .build().also {
                p = it
                it.setSeekParameters(SeekParameters.CLOSEST_SYNC)
                it.setVideoSurface(r.surface)
                it.addListener(object : Player.Listener {
                    override fun onTracksChanged(t: androidx.media3.common.Tracks) {
                        hdr = t.groups.any { g -> g.type == C.TRACK_TYPE_VIDEO && (0 until g.length).any { i -> g.isTrackSelected(i) && g.getTrackFormat(i).colorInfo?.colorTransfer == C.COLOR_TRANSFER_ST2084 } }
                    }
                    override fun onPlayerError(e: PlaybackException) { Log.i(TAG, "no small pictures: ${e.errorCodeName}"); release() }
                })
                it.setMediaItem(item, now * 10_000L)
                it.playWhenReady = false
                it.prepare()
            }
    }

    private fun small(i: Image): Bitmap {
        val t = if (hdr) PQ else null
        val r = i.cropRect; val w = 310; val hh = (w * r.height() / maxOf(1, r.width())).coerceIn(100, 310)
        val pl = i.planes[0]; val px = pl.buffer; val out = IntArray(w * hh)
        fun at(o: Int) = (px.get(o).toInt() and 255).let { if (t == null) it else t[it] }
        for (b in 0 until hh) {
            val line = (r.top + b * r.height() / hh) * pl.rowStride
            for (a in 0 until w) { val o = line + (r.left + a * r.width() / w) * pl.pixelStride; out[b * w + a] = (255 shl 24) or (at(o) shl 16) or (at(o + 1) shl 8) or at(o + 2) }
        }
        return Bitmap.createBitmap(out, w, hh, Bitmap.Config.ARGB_8888)
    }
    fun release() {
        if (dead) return
        dead = true; h.removeCallbacksAndMessages(null); now = -1
        p?.release(); p = null
        wh.post { reader?.close(); work.quitSafely() }
    }
    private companion object {
        const val TAG = "LampaNPlayer"
        // HDR light (PQ) as an ordinary screen shows it
        val PQ = IntArray(256) { i ->
            val e = (i / 255.0).pow(1 / 78.84375)
            val nits = 10000 * ((e - 0.8359375).coerceAtLeast(0.0) / (18.8515625 - 18.6875 * e)).pow(1 / 0.1593017578125)
            val x = nits / 50
            (255 * (x * (1 + x / 16) / (1 + x)).coerceIn(0.0, 1.0).pow(1 / 2.2) * 1.12).toInt().coerceIn(0, 255)
        }
    }
}
