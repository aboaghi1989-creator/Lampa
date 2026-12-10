package app.lampan.player

import android.net.Uri
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DataSource
import androidx.media3.datasource.DataSpec
import androidx.media3.datasource.TransferListener
import okhttp3.Call
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.IOException
import java.io.InterruptedIOException
import java.io.RandomAccessFile
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import java.util.concurrent.Future
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/**
 * MODS's own files are 15-60 GB and its server needs 3 to 20 seconds for every place in them that is asked for. The player
 * asks for the beginning, then for the index at the end, then for the beginning again. Here the first two are fetched at the same
 * time, and for the next episode while this one still plays.
 */
class Ahead(private val dir: File, http: OkHttpClient, val url: String, headers: Map<String, String>, head: Long, private val say: (String) -> Unit = {}) {
    /** A piece of the file, read while it is still growing. from < 0: the last bytes of the file. */
    inner class Part(private val from: Long, val max: Long) {
        private val lock = Object()
        private val file = File.createTempFile("part", null, dir)
        private val disk = RandomAccessFile(file, "rw")
        @Volatile var start = from; private set
        @Volatile var total = -1L; private set
        @Volatile var have = 0L; private set
        @Volatile var done = false; private set
        @Volatile var failed = false; private set
        @Volatile private var call: Call? = null
        @Volatile private var gone = false

        fun fetch(http: Call.Factory, headers: Map<String, String>) = thread(isDaemon = true, name = "ahead") {
            val t = System.nanoTime()
            fun ms() = (System.nanoTime() - t) / 1_000_000
            val me = if (from < 0) "index" else "beginning"
            var tries = 0
            while (true) try {
                val q = Request.Builder().url(url).apply { headers.forEach { (k, v) -> header(k, v) } }.header("Range", if (from < 0) "bytes=-$max" else "bytes=$from-${from + max - 1}").build()
                http.newCall(q).also { call = it }.execute().use { r ->
                    say("$me: ${r.code} after ${ms()} ms")
                    val range = Regex("""bytes (\d+)-\d+/(\d+)""").find(r.header("Content-Range").orEmpty())
                    if (r.code != 206 || range == null) throw IOException("no such part")
                    val b = ByteArray(128 * 1024); val s = r.body!!.byteStream(); var n = 0
                    // the server sometimes sends something that is no film: not passed on
                    if (from == 0L) { while (n < 12) { val m = s.read(b, n, 12 - n); if (m < 0) break; n += m }; if (!film(b, n)) throw NoFilm(b.take(n).joinToString("") { "%02x".format(it) }) }
                    synchronized(lock) { if (n > 0) { disk.seek(0); disk.write(b, 0, n); have = n.toLong() }; start = range.groupValues[1].toLong(); total = range.groupValues[2].toLong(); lock.notifyAll() }
                    while (have < max) {
                        // the small index first: nothing plays without it
                        while (from == 0L && have > 2_500_000 && !index().done && !gone) Thread.sleep(40)
                        n = s.read(b, 0, minOf(b.size.toLong(), max - have).toInt()); if (n < 0) break
                        synchronized(lock) { if (gone) return@thread; disk.seek(have); disk.write(b, 0, n); have += n; lock.notifyAll() }
                    }
                    if (have == 0L) throw IOException("empty")
                    say("$me: ${have / 1_000_000} MB after ${ms()} ms")
                }
                break
            } catch (e: Exception) {
                if (!gone) say("$me: ${e.javaClass.simpleName} ${(e as? NoFilm)?.message.orEmpty()} after ${ms()} ms, ${have / 1_000_000} MB")
                if (e is NoFilm && !gone && ++tries < 4) { Thread.sleep(700); continue }
                if (have == 0L) failed = true
                break
            }
            synchronized(lock) { done = true; lock.notifyAll() }
        }

        /** Waits for the source's answer. */
        fun known(): Boolean { synchronized(lock) { while (total < 0 && !done) lock.wait() }; return total > 0 && !failed }

        /** Bytes at a place of the file; 0: the part ends here. */
        fun read(at: Long, b: ByteArray, off: Int, len: Int): Int = synchronized(lock) {
            while (start + have <= at && !done) lock.wait()
            val n = minOf(len.toLong(), start + have - at).toInt()
            if (n <= 0 || gone) return 0
            disk.seek(at - start); disk.readFully(b, off, n); n
        }
        fun close() { call?.cancel(); synchronized(lock) { gone = true; done = true; lock.notifyAll(); runCatching { disk.close() }; file.delete() } }
    }

    private fun index() = tail
    private class NoFilm(m: String) : IOException(m)
    // Matroska, MP4, AVI, MPEG-TS
    private fun film(b: ByteArray, n: Int) = n >= 8 && (b[0] == 0x1A.toByte() && b[1] == 0x45.toByte() || String(b, 4, 4, Charsets.ISO_8859_1) in setOf("ftyp", "moov", "free", "mdat", "wide", "skip") || String(b, 0, 4, Charsets.ISO_8859_1) == "RIFF" || b[0] == 0x47.toByte() || b[4] == 0x47.toByte())
    private val slow = Again(http.newBuilder().readTimeout(60, TimeUnit.SECONDS).build()) { say(it) }
    val head = Part(0, head)
    val tail = Part(-1, 3L * 1024 * 1024)
    init { this.head.fetch(slow, headers); tail.fetch(slow, headers) }

    /** The part that holds this place, or null: ask the source. */
    fun at(p: Long): Part? {
        if (p < head.max) return head.takeIf { it.known() && p < it.start + maxOf(it.have, if (it.done) 0 else it.max) }
        // the player knows the file's length by now, so the first answer is here
        if (head.total > 0 && p < head.total - tail.max) return null
        return tail.takeIf { it.known() && p >= it.start }
    }
    fun about(): String { val b = ByteArray(8); val n = if (head.have >= 8) runCatching { head.read(0, b, 0, 8) }.getOrDefault(0) else 0; return "beginning ${head.have} of ${head.max}${if (head.failed) " failed" else ""} ${b.take(n).joinToString("") { "%02x".format(it) }}, index ${tail.have}${if (tail.failed) " failed" else ""}" }
    fun ready() = head.done && !head.failed && tail.done && !tail.failed
    fun close() { head.close(); tail.close() }
}

/** Reads from what was fetched ahead, then goes on from the source. */
@OptIn(UnstableApi::class)
class AheadSource(private val make: DataSource.Factory, private val find: (String) -> Ahead?) : DataSource {
    class Factory(private val net: DataSource.Factory, private val find: (String) -> Ahead?) : DataSource.Factory { override fun createDataSource() = AheadSource(net, find) }

    private var net = make.createDataSource()
    private val ears = ArrayList<TransferListener>()
    private var spec: DataSpec? = null
    private var part: Ahead.Part? = null
    private var pos = 0L; private var first = 0L; private var end = 0L
    private var open = false
    private val shelf = ByteArray(64 * 1024); private var shelfAt = 0L; private var shelfLen = 0
    private var later: Future<*>? = null; private var laterAt = 0L

    override fun addTransferListener(l: TransferListener) { ears += l; net.addTransferListener(l) }
    override fun getUri(): Uri? = if (part != null) spec?.uri else net.uri
    override fun getResponseHeaders(): Map<String, List<String>> = if (part != null) emptyMap() else net.responseHeaders

    override fun open(s: DataSpec): Long {
        spec = s; pos = s.position; first = pos; part = null; shelfLen = 0
        val p = try { find(s.uri.toString())?.at(pos) } catch (e: InterruptedException) { throw InterruptedIOException() }
        if (p == null) { open = true; return net.open(s) }
        part = p; end = if (s.length == C.LENGTH_UNSET.toLong()) p.total else minOf(p.total, pos + s.length)
        return end - pos
    }

    override fun read(b: ByteArray, off: Int, len: Int): Int {
        if (len == 0) return 0
        val p = part ?: return net.read(b, off, len)
        if (pos >= end) return C.RESULT_END_OF_INPUT
        val most = minOf(len.toLong(), end - pos).toInt()
        // the index is read a few bytes at a time: from memory, not each time from the disk
        if (pos !in shelfAt until shelfAt + shelfLen && most < shelf.size) {
            shelfLen = try { p.read(pos, shelf, 0, shelf.size) } catch (e: InterruptedException) { throw InterruptedIOException() }
            shelfAt = pos
        }
        val here = (shelfAt + shelfLen - pos).takeIf { pos >= shelfAt && it > 0 }?.toInt() ?: 0
        val n = if (here > 0) minOf(most, here).also { System.arraycopy(shelf, (pos - shelfAt).toInt(), b, off, it) }
            else if (most < shelf.size) 0 else try { p.read(pos, b, off, most) } catch (e: InterruptedException) { throw InterruptedIOException() }
        if (n > 0) {
            pos += n
            // it is really being played: ask the source for what comes after this part already now
            val stop = p.start + if (p.done) p.have else p.max
            if (later == null && p.max > 45_000_000 && pos - first > 1_500_000 && (p.done || stop - pos < 45_000_000) && stop < end) goOn(stop)
            return n
        }
        // the end of the part
        if (later != null && laterAt != pos) drop()
        val from = later ?: goOn(pos)
        try { from.get() } catch (e: InterruptedException) { throw InterruptedIOException() } catch (e: ExecutionException) { throw e.cause as? IOException ?: IOException(e.cause) }
        part = null; later = null
        return net.read(b, off, len)
    }

    private fun goOn(at: Long): Future<*> {
        val s = spec!!.buildUpon().setPosition(at).setLength(if (spec!!.length == C.LENGTH_UNSET.toLong()) C.LENGTH_UNSET.toLong() else end - at).build()
        open = true; laterAt = at; val n = net
        return pool.submit { n.open(s) }.also { later = it }
    }

    /** The request made early isn't wanted: it is given up, never waited for, and a new connection takes its place. */
    private fun drop() {
        val l = later ?: return; val n = net
        later = null; open = false
        if (l.isDone) { runCatching { n.close() }; return }
        l.cancel(true); net = make.createDataSource().also { x -> ears.forEach(x::addTransferListener) }
        pool.execute { Thread.sleep(500); runCatching { n.close() } }
    }
    override fun close() {
        drop(); part = null; spec = null
        if (open) { open = false; net.close() }
    }
    private companion object { val pool = Executors.newCachedThreadPool { Thread(it, "ahead-next").apply { isDaemon = true } } }
}
