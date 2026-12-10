package app.lampan.player

/** SRT, WebVTT and (text only) ASS: subtitles that come as a file of their own. */
object Subtitles {
    class Line(val start: Long, val end: Long, val text: String)

    private val time = Regex("""(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})""")
    private fun ms(m: MatchResult): Long {
        val (h, mi, s, f) = m.destructured
        return ((h.ifEmpty { "0" }.toLong() * 60 + mi.toLong()) * 60 + s.toLong()) * 1000 + f.padEnd(3, '0').toLong()
    }

    fun parse(raw: String): List<Line> {
        val t = raw.removePrefix("﻿").replace("\r\n", "\n").replace('\r', '\n')
        val out = if (Regex("""(?m)^Dialogue:""").containsMatchIn(t)) ass(t) else blocks(t)
        return out.filter { it.end > it.start && it.text.isNotBlank() }.sortedBy { it.start }
    }

    private fun blocks(t: String) = t.split(Regex("\n[ \t]*\n")).mapNotNull { b ->
        val rows = b.trim('\n').split('\n')
        val i = rows.indexOfFirst { "-->" in it }
        if (i < 0) return@mapNotNull null
        val m = time.findAll(rows[i]).toList()
        if (m.size < 2) null else Line(ms(m[0]), ms(m[1]), clean(rows.drop(i + 1).joinToString("\n")))
    }

    private fun ass(t: String) = t.lineSequence().filter { it.startsWith("Dialogue:") }.mapNotNull { l ->
        val p = l.substringAfter(':').split(',', limit = 10)
        if (p.size < 10) return@mapNotNull null
        val a = time.find(p[1]); val b = time.find(p[2])
        // ASS counts hundredths of a second
        if (a == null || b == null) null else Line(ms(a), ms(b), clean(p[9].replace("\\N", "\n").replace("\\n", "\n").replace("\\h", " ")))
    }.toList()

    private fun clean(s: String) = s.replace(Regex("""<[^>]*>|\{[^}]*\}"""), "").replace("&nbsp;", " ").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").trim()

    /** What is said at [at]: lines that overlap are shown together. */
    fun at(lines: List<Line>, at: Long): String {
        // sorted by start: nothing after the first line that starts later can be on the screen
        val out = ArrayList<String>(2)
        for (l in lines) { if (l.start > at) break; if (at < l.end) out += l.text }
        return out.joinToString("\n")
    }
}
