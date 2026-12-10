package app.lampan.player

import android.media.MediaFormat
import androidx.annotation.OptIn
import androidx.media3.common.util.ThrowingRunnable
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.mediacodec.MediaCodecAdapter
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * HDR films of some sources have lost the note that says how bright they were made (FXpro, ManGo). The TV then guesses
 * and darkens everything. They get the usual note: in the decoder's settings, and (the TCL's decoder only believes the
 * video itself) inside the video, before each picture a film can start from — where films that have it carry it.
 * A film that carries its own note keeps it. Dolby Vision is not touched.
 */
@OptIn(UnstableApi::class)
class Hdr(private val make: MediaCodecAdapter.Factory, private val brighter: () -> Boolean, private val say: (String) -> Unit) : MediaCodecAdapter.Factory {
    override fun createAdapter(c: MediaCodecAdapter.Configuration): MediaCodecAdapter {
        val f = c.mediaFormat; val mime = f.getString(MediaFormat.KEY_MIME).orEmpty()
        if (mime.startsWith("video/") && mime != "video/dolby-vision" && f.containsKey(MediaFormat.KEY_COLOR_TRANSFER) && f.getInteger(MediaFormat.KEY_COLOR_TRANSFER) == MediaFormat.COLOR_TRANSFER_ST2084) {
            val own = f.containsKey(MediaFormat.KEY_HDR_STATIC_INFO); val nits = if (brighter()) 500 else 1000
            if (own) { say("HDR brightness: the film's own"); return make.createAdapter(c) }
            f.setByteBuffer(MediaFormat.KEY_HDR_STATIC_INFO, note(nits))
            val a = make.createAdapter(c)
            if (mime != "video/hevc") { say("HDR brightness: $nits nits given to the decoder"); return a }
            say("HDR brightness: $nits nits given to the TV")
            return Into(a, sei(nits), say)
        }
        return make.createAdapter(c)
    }

    /** Puts the note into the video before every picture a film can start from, until the film shows it has one itself. */
    class Into(private val a: MediaCodecAdapter, private val sei: ByteArray, private val say: (String) -> Unit) : MediaCodecAdapter by a {
        private var own = false
        private var n = 0
        override fun <E : Exception> useBuffer(r: ThrowingRunnable<E>) = a.useBuffer(r)
        override fun registerOnBufferAvailableListener(l: MediaCodecAdapter.OnBufferAvailableListener) = a.registerOnBufferAvailableListener(l)
        override fun queueInputBuffer(index: Int, offset: Int, size: Int, us: Long, flags: Int) {
            var s = size
            if (!own && size > 0) try {
                val b = a.getInputBuffer(index)
                if (b != null) {
                    val at = place(b, offset, size)
                    when {
                        at == -2 -> { own = true; say("HDR brightness: the film has its own after all") }
                        at >= 0 && offset + size + sei.size <= b.capacity() -> {
                            val tail = ByteArray(offset + size - at); val d = b.duplicate()
                            d.position(at); d.get(tail); d.position(at); d.put(sei); d.put(tail); s = size + sei.size
                            if (n++ == 0) say("HDR brightness: note put into the video")
                        }
                    }
                }
            } catch (e: Exception) { own = true; say("HDR brightness: couldn't put the note in: $e") }
            a.queueInputBuffer(index, offset, s, us, flags)
        }
    }

    companion object {
        /** CTA-861.3: P3 colours, D65 white, the brightest and darkest light of the studio's screen, of the film, of a whole picture. */
        fun note(nits: Int): ByteBuffer = ByteBuffer.allocateDirect(25).order(ByteOrder.LITTLE_ENDIAN).apply {
            put(0); intArrayOf(34000, 16000, 13250, 34500, 7500, 3000, 15635, 16450, nits, 50, nits, nits * 2 / 5).forEach { putShort(it.toShort()) }; rewind()
        }

        /** The same as an HEVC message (SEI 137 mastering display, 144 content light), with its start code. */
        fun sei(nits: Int): ByteArray {
            val p = java.io.ByteArrayOutputStream()
            fun u16(v: Int) { p.write(v shr 8 and 255); p.write(v and 255) }
            fun u32(v: Int) { u16(v ushr 16); u16(v and 0xFFFF) }
            p.write(137); p.write(24)
            intArrayOf(13250, 34500, 7500, 3000, 34000, 16000, 15635, 16450).forEach(::u16)   // green, blue, red, white
            u32(nits * 10000); u32(500)
            p.write(144); p.write(4); u16(nits); u16(nits * 2 / 5)
            p.write(0x80)
            val o = java.io.ByteArrayOutputStream(); o.write(byteArrayOf(0, 0, 0, 1, 0x4E, 0x01)); var z = 0
            for (x in p.toByteArray()) { val v = x.toInt() and 255; if (z >= 2 && v <= 3) { o.write(3); z = 0 }; o.write(v); z = if (v == 0) z + 1 else 0 }
            return o.toByteArray()
        }

        /** Where the note goes in this picture: -1 not a starting picture, -2 it has its own note. */
        fun place(b: ByteBuffer, off: Int, size: Int): Int {
            val end = off + size; var i = off; var first = -1; var second = -1; var start = false
            while (i + 3 < end) {
                if (b.get(i).toInt() == 0 && b.get(i + 1).toInt() == 0 && b.get(i + 2).toInt() == 1) {
                    val t = b.get(i + 3).toInt() shr 1 and 0x3F; val at = if (i > off && b.get(i - 1).toInt() == 0) i - 1 else i
                    if (first < 0) first = t else if (second < 0) second = at
                    if (t in 16..21) start = true
                    if (t == 39 && i + 5 < end && (b.get(i + 5).toInt() and 255) == 137) return -2
                    i += 3
                } else i++
            }
            if (!start || first < 0) return -1
            return if (first == 35) (if (second >= 0) second else -1) else off
        }
    }
}
