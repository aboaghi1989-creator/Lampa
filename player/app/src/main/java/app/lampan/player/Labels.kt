package app.lampan.player

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.view.View

/**
 * The format labels after "year • genre • length" over a stopped film, placed and sized as Netflix does:
 * an outlined 4K / HD box, then a two-line Dolby mark (VISION · ATMOS). Only what really reaches the TV:
 * Dolby Vision only when the TV shows it (else an HDR box), Atmos only when it is sent on as it is (else 5.1 / 7.1).
 * A copy filmed in a cinema gets a TS box first.
 */
object Labels {
    fun of(width: Int, height: Int, mime: String?, codecs: String?, transfer: Int, vDec: String,
           aMime: String?, channels: Int, aDec: String, cam: Boolean, tvDv: Boolean): List<String> {
        val out = ArrayList<String>()
        if (cam) out += "TS"
        val big = maxOf(width, height); val small = minOf(width, height)
        if (big >= 3200 || small >= 2000) out += "4K" else if (big >= 1250 || small >= 700) out += "HD"
        val dv = tvDv && vDec.lowercase().let { "dolby" in it || "dvhe" in it || "dvav" in it } &&
            (mime == "video/dolby-vision" || codecs.orEmpty().lowercase().matches(Regex("""^dv(he|h1|av|a1).*""")))
        val atmos = aMime == "audio/eac3-joc" && aDec.isEmpty()
        if (!dv && (transfer == 6 || transfer == 7 || codecs.orEmpty().lowercase().matches(Regex("""^dv(he|h1).*""")))) out += "HDR"
        if (dv) out += "DV"
        if (atmos) out += "ATMOS" else if (channels == 8) out += "7.1" else if (channels == 6) out += "5.1"
        return out
    }

    /** Netflix's sizes, measured in its paused-details frame (1920 wide) and turned into our 1280 units against the text. */
    fun views(c: Context, k: Kit, list: List<String>): List<View> {
        val out = ArrayList<View>()
        val dolby = list.filter { it == "DV" || it == "ATMOS" }
        list.forEach { t -> if (t != "DV" && t != "ATMOS") out += Box(c, k, t) }
        if (dolby.isNotEmpty()) out.add(out.indexOfFirst { it is Box && (it.t == "5.1" || it.t == "7.1") }.let { if (it < 0) out.size else it },
            Mark(c, k, dolby.joinToString("·") { if (it == "DV") "VISION" else "ATMOS" }))
        return out
    }

    private val GREY = 0xFFB3B3B3.toInt()

    /** Outlined box: 44×32 px with a 2 px light grey line and 5 px corners; bold white text 17 px tall. */
    class Box(c: Context, private val k: Kit, val t: String) : View(c) {
        private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; color = GREY; strokeWidth = k.px * 1.3f }
        private val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; typeface = k.face(800); textSize = k.px * 15.5f }
        private val h = k.px * 21f
        private val w = maxOf(k.px * 29f, ink.measureText(t) + k.px * 11f)
        override fun onMeasure(a: Int, b: Int) = setMeasuredDimension(w.toInt() + 1, h.toInt() + 1)
        override fun onDraw(cv: Canvas) {
            val s = line.strokeWidth / 2
            cv.drawRoundRect(RectF(s, s, w - s, h - s), k.px * 3.3f, k.px * 3.3f, line)
            val r = android.graphics.Rect(); ink.getTextBounds(t, 0, t.length, r)
            cv.drawText(t, (w - ink.measureText(t)) / 2, (h + r.height()) / 2 - r.bottom, ink)
        }
    }

    /** Two lines, 113×34 px: "Dolby" on top, the formats in spaced capitals underneath, as wide as the whole mark. */
    class Mark(c: Context, private val k: Kit, private val low: String) : View(c) {
        private val top = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; typeface = k.face(800); textSize = k.px * 13.5f }
        private val bottom = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; typeface = k.face(800); textSize = k.px * 9.4f }
        private val h = k.px * 22.5f
        private val w = maxOf(k.px * (if ("·" in low) 75f else 46f), top.measureText("Dolby"), bottom.measureText(low))
        override fun onMeasure(a: Int, b: Int) = setMeasuredDimension(w.toInt() + 1, h.toInt() + 1)
        override fun onDraw(cv: Canvas) {
            cv.drawText("Dolby", (w - top.measureText("Dolby")) / 2, k.px * 11.5f, top)
            // spread the capitals over the full width, as the mark does
            val gap = if (low.length > 1) (w - bottom.measureText(low)) / (low.length - 1) else 0f
            var x = 0f
            low.forEach { ch -> val s = ch.toString(); cv.drawText(s, x, h - k.px * 1f, bottom); x += bottom.measureText(s) + gap }
        }
    }
}
