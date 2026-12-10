package app.lampan.player

import android.media.MediaFormat
import androidx.annotation.OptIn
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.mediacodec.MediaCodecAdapter
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * HDR films of some sources have lost the note that says how bright they were made (FXpro, ManGo). The TV then guesses, often
 * 4000 nits, and darkens everything to fit. They get the usual note instead. One that the film carries itself wins in the decoder.
 */
@OptIn(UnstableApi::class)
class Hdr(private val make: MediaCodecAdapter.Factory, private val brighter: () -> Boolean, private val say: (String) -> Unit) : MediaCodecAdapter.Factory {
    override fun createAdapter(c: MediaCodecAdapter.Configuration): MediaCodecAdapter {
        val f = c.mediaFormat; val mime = f.getString(MediaFormat.KEY_MIME).orEmpty()
        if (mime.startsWith("video/") && mime != "video/dolby-vision" && f.containsKey(MediaFormat.KEY_COLOR_TRANSFER) && f.getInteger(MediaFormat.KEY_COLOR_TRANSFER) == MediaFormat.COLOR_TRANSFER_ST2084) {
            val own = f.containsKey(MediaFormat.KEY_HDR_STATIC_INFO); val nits = if (brighter()) 500 else 1000
            if (!own) f.setByteBuffer(MediaFormat.KEY_HDR_STATIC_INFO, note(nits))
            say(if (own) "HDR brightness: the film's own" else "HDR brightness: $nits nits given to the TV")
        }
        return make.createAdapter(c)
    }
    companion object {
        /** CTA-861.3: P3 colours, D65 white, the brightest and darkest light of the studio's screen, of the film, of a whole picture. */
        fun note(nits: Int): ByteBuffer = ByteBuffer.allocateDirect(25).order(ByteOrder.LITTLE_ENDIAN).apply {
            put(0); intArrayOf(34000, 16000, 13250, 34500, 7500, 3000, 15635, 16450, nits, 50, nits, nits * 2 / 5).forEach { putShort(it.toShort()) }; rewind()
        }
    }
}
