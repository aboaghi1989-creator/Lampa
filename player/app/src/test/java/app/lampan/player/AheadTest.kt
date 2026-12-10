package app.lampan.player

import com.sun.net.httpserver.HttpServer
import okhttp3.OkHttpClient
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import java.net.InetSocketAddress
import java.nio.file.Files
import java.util.concurrent.Executors
import org.junit.Test

class AheadTest {
    private val file = ByteArray(20_000_000) { (it * 31 + it / 977).toByte() }.also { it[0] = 0x1A; it[1] = 0x45 }
    @Volatile private var junk = 0
    private fun server(ranges: Boolean, wait: Long) = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
        executor = Executors.newCachedThreadPool { Thread(it).apply { isDaemon = true } }
        createContext("/") { x ->
            Thread.sleep(wait)
            val r = x.requestHeaders.getFirst("Range").removePrefix("bytes=")
            val a = if (r.startsWith("-")) file.size + r.toInt() else r.substringBefore('-').toInt(); val b = if (r.startsWith("-")) file.size - 1 else minOf(r.substringAfter('-').toInt(), file.size - 1)
            if (ranges) { x.responseHeaders.add("Content-Range", "bytes $a-$b/${file.size}"); x.sendResponseHeaders(206, (b - a + 1).toLong()); runCatching { if (a == 0 && junk-- > 0) x.responseBody.write(ByteArray(b + 1)) else x.responseBody.write(file, a, b - a + 1) } }
            else x.sendResponseHeaders(404, -1)
            x.close()
        }
        start()
    }
    private fun all(p: Ahead.Part, from: Long): ByteArray { val out = java.io.ByteArrayOutputStream(); val b = ByteArray(50_000); var at = from; while (true) { val n = p.read(at, b, 0, b.size); if (n == 0) return out.toByteArray(); out.write(b, 0, n); at += n } }

    @Test fun beginningAndIndexTogether() {
        val s = server(true, 600); val dir = Files.createTempDirectory("a").toFile(); val t = System.currentTimeMillis()
        val a = Ahead(dir, OkHttpClient(), "http://127.0.0.1:${s.address.port}/f", emptyMap(), 2_000_000)
        val h = a.at(0)!!; assertTrue(all(h, 100).contentEquals(file.copyOfRange(100, 2_000_000))); assertEquals(file.size.toLong(), h.total)
        assertEquals(null, a.at(5_000_000))
        val e = a.at(19_000_000)!!; assertTrue(all(e, 19_000_000).contentEquals(file.copyOfRange(19_000_000, file.size)))
        assertTrue("together, not one after the other", System.currentTimeMillis() - t < 1150)
        assertTrue(a.ready()); a.close(); assertEquals(0, dir.list()!!.size); s.stop(0)
    }
    @Test fun junkFirst() {
        junk = 2; val s = server(true, 10); val dir = Files.createTempDirectory("a").toFile()
        val a = Ahead(dir, OkHttpClient(), "http://127.0.0.1:${s.address.port}/f", emptyMap(), 2_000_000)
        assertTrue(all(a.at(0)!!, 0).contentEquals(file.copyOfRange(0, 2_000_000))); a.close(); s.stop(0)
    }
    @Test fun askedAgain() {
        val n = java.util.concurrent.atomic.AtomicInteger()
        val s = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
            executor = Executors.newCachedThreadPool { Thread(it).apply { isDaemon = true } }
            createContext("/hang") { x -> if (n.incrementAndGet() == 1) Thread.sleep(8000); x.sendResponseHeaders(200, 2); runCatching { x.responseBody.write("ok".toByteArray()) }; x.close() }
            createContext("/quick") { x -> n.incrementAndGet(); x.sendResponseHeaders(404, -1); x.close() }
            start()
        }
        val u = "http://127.0.0.1:${s.address.port}"; val http = Again(OkHttpClient(), after = 300); fun q(p: String) = okhttp3.Request.Builder().url(u + p).build()
        val t = System.currentTimeMillis(); http.newCall(q("/hang")).execute().use { assertEquals("ok", it.body!!.string()) }
        assertTrue(System.currentTimeMillis() - t < 2000); assertEquals(2, n.get())
        n.set(0); http.newCall(q("/quick")).execute().use { assertEquals(404, it.code) }; Thread.sleep(500); assertEquals(1, n.get())
        n.set(0); val c = http.newCall(q("/hang")); kotlin.concurrent.thread { Thread.sleep(100); c.cancel() }
        assertTrue(runCatching { c.execute() }.exceptionOrNull() is java.io.IOException); Thread.sleep(500); assertEquals(1, n.get()); s.stop(0)
    }
    @Test fun refused() {
        val s = server(false, 50); val dir = Files.createTempDirectory("a").toFile()
        val a = Ahead(dir, OkHttpClient(), "http://127.0.0.1:${s.address.port}/f", emptyMap(), 2_000_000)
        assertEquals(null, a.at(0)); assertEquals(null, a.at(19_000_000)); assertTrue(!a.ready()); a.close(); s.stop(0)
    }
}
