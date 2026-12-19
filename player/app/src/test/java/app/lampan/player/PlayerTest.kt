package app.lampan.player

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PlayerTest {
    @Test fun srt() {
        val l = Subtitles.parse("﻿1\r\n00:00:01,500 --> 00:00:03,000\r\n<i>Привет,</i>\r\nмир\r\n\r\n2\r\n00:00:02,000 --> 00:00:04,000\r\nOne\r\n")
        assertEquals(2, l.size); assertEquals("Привет,\nмир", l[0].text)
        assertEquals("", Subtitles.at(l, 1000)); assertEquals("Привет,\nмир\nOne", Subtitles.at(l, 2500)); assertEquals("One", Subtitles.at(l, 3500)); assertEquals("", Subtitles.at(l, 4000))
    }
    @Test fun vttWithoutHours() {
        val l = Subtitles.parse("WEBVTT\n\nNOTE x\n\n00:01.000 --> 00:02.500 line:90%\nA &amp; B\n")
        assertEquals(1, l.size); assertEquals(1000L, l[0].start); assertEquals(2500L, l[0].end); assertEquals("A & B", l[0].text)
    }
    @Test fun ass() {
        val l = Subtitles.parse("[Events]\nDialogue: 0,0:00:01.50,0:00:02.00,Default,,0,0,0,,{\\an8}Hi, there\\Nyou\n")
        assertEquals("Hi, there\nyou", l[0].text); assertEquals(1500L, l[0].start)
    }
    @Test fun film() {
        val f = Film("""{"t":"abcdefgh1","title":"T","url":"http://x/1.m3u8","q":[{"n":"720p","u":"http://x/7"},{"n":"2160p","u":"http://x/4"}],"pos":12.5,"headers":{"Referer":"http://r","Bad":"a\nb"},"segments":{"skip":[{"start":10,"end":40}],"ad":[]}}""")
        assertEquals("2160p", f.qualities[0].name); assertEquals(12500L, f.startMs); assertEquals(setOf("Referer"), f.headers.keys)
        assertEquals(40000L, f.skips[0].end); assertTrue(!f.canList && !f.next && f.ads.isEmpty())
    }
    @Test fun dubsAndEpisodes() {
        val f = Film("""{"t":"abcdefgh1","title":"T","url":"http://x/1","s":1,"e":1,"line":"S1: E1","next":true,"tail":false,"voice":"A","voices":["A","Оригинал (ENG)"],"min":1600,"pos":90,
            "dubs":[{"n":"A","url":"http://x/1","q":[],"subs":[]},{"n":"Оригинал (ENG)","url":"http://x/o","q":[{"n":"2160p","u":"http://x/o4"}],"subs":[],"headers":{"Referer":"http://o"}}],
            "queue":[{"url":"http://x/2","s":1,"e":2,"line":"S1: E2","pos":0,"subs":[{"label":"ru","url":"http://s"}]},{"url":"http://x/3","s":1,"e":3,"line":"S1: E3","pos":30}]}""")
        val o = f.dub("Оригинал (ENG)")!!
        assertEquals("http://x/o", o.url); assertEquals(listOf("en", "ru"), o.languages); assertEquals("Оригинал (ENG)", o.voice); assertEquals(1, o.qualities.size); assertEquals("http://x/1", o.dub("A")!!.url)
        assertEquals(null, f.dub("B"))
        val n = f.following()!!
        assertEquals(2, n.episode); assertEquals("S1: E2", n.line); assertEquals(0L, n.startMs); assertEquals(1, n.subs.size); assertEquals(0, n.min); assertTrue(n.next && n.ready)
        val l = n.following()!!
        assertEquals("http://x/3", l.url); assertEquals(30000L, l.startMs); assertTrue(!l.next && l.following() == null)
        assertEquals("http://x/1", f.url)
    }
    @Test fun smallerVersion() {
        val f = Film("""{"t":"abcdefgh1","url":"http://x/1","voice":"[DV] Дубляж","max":30000,"hdr":"bright","dubs":[{"n":"[DV] Дубляж","url":"http://x/1"},{"n":"Многоголосый","url":"http://x/2"},{"n":"[Remux] Дубляж","url":"http://x/3"},{"n":"Дубляж","url":"http://x/4"},{"n":"[UKR] Украинский","url":"http://x/5"},{"n":"[+UKR] Дубляж","url":"http://x/6"}]}""")
        val v = f.versions(); assertEquals(listOf("Многоголосый", "[Remux] Дубляж", "Дубляж", "[+UKR] Дубляж"), v.map { it.voice }); assertTrue(f.brighter)
        val s = v.zip(listOf(29000L, 70000L, 12000L, 18000L)).map { Fit.Version(it.first, it.second) }
        assertEquals("[+UKR] Дубляж", Fit.best(f.voice, f.max, s)!!.film.voice); assertEquals("Многоголосый", Fit.best("x", f.max, s)!!.film.voice)
        assertEquals("Многоголосый", Fit.best(f.voice, f.max, s.take(2))!!.film.voice); assertEquals(null, Fit.best(f.voice, 5000, s))
    }
    @Test fun hdrNote() {
        val b = Hdr.note(1000); assertEquals(25, b.remaining()); assertEquals(0, b.get(0).toInt()); assertEquals(1000, b.getShort(17).toInt()); assertEquals(50, b.getShort(19).toInt()); assertEquals(400, b.getShort(23).toInt())
    }
    @Test fun hdrInVideo() {
        val sei = Hdr.sei(1000)
        assertEquals(listOf(0, 0, 0, 1, 0x4E, 1, 137, 24), sei.take(8).map { it.toInt() and 255 })
        // 0.05 nits = 00 00 01 F4: a 3 goes in between, so it doesn't read as a start code
        assertTrue(sei.toList().windowed(4).any { it.map { x -> x.toInt() and 255 } == listOf(0, 0, 3, 1) })
        fun buf(vararg nal: Int) = java.nio.ByteBuffer.wrap(nal.flatMap { listOf(0, 0, 0, 1, it shl 1, 1, 0xAA, 0xBB) }.map { it.toByte() }.toByteArray())
        assertEquals(0, Hdr.place(buf(32, 33, 34, 19), 0, 32)); assertEquals(8, Hdr.place(buf(35, 32, 19), 0, 24)); assertEquals(-1, Hdr.place(buf(1), 0, 8))
        val own = buf(39, 19); own.put(6, 137.toByte()); assertEquals(-2, Hdr.place(own, 0, 16))
    }
    @Test fun update() {
        assertEquals(3, Upd.number("player-3")); assertEquals(0, Upd.number("2.79")); assertTrue(Upd.newer(3, 2)); assertTrue(!Upd.newer(2, 2))
    }
    @Test fun reportReadBack() {
        val r = org.json.JSONObject(Report.old("""{"state":"play","pos":12.5}"""))
        assertEquals(true, r.getBoolean("kept")); assertEquals("play", r.getString("state")); assertEquals(12.5, r.getDouble("pos"), 0.0)
        assertEquals("", Report.old("")); assertEquals("{}", Report.old("{}"))
    }
    @Test fun report() {
        Report.set("abcdefgh1", """{"state":"end"}""")
        assertEquals("""{"state":"end"}""", Report.answer("GET /r/abcdefgh1?x=1 HTTP/1.1"))
        assertEquals("""{"state":"none"}""", Report.answer("GET /r/other HTTP/1.1")); assertEquals("""{"state":"none"}""", Report.answer(""))
    }
    @Test fun sameDub() {
        assertTrue(Dub.same("rus MVO [NewStudio] 5.1", "NewStudio"))
        assertTrue(Dub.same("Многоголосый закадровый | LostFilm", "LostFilm"))
        assertTrue(Dub.same("HDrezka Studio", "rus MVO [HDrezka Studio] / EAC3"))
        assertTrue(!Dub.same("NewStudio", "HDrezka"))
        assertTrue(!Dub.same("MVO 5.1", "DVO 5.1") || Dub.norm("MVO 5.1") == Dub.norm("DVO 5.1"))
    }
    @Test fun formatLabelsOnlyWhatPlays() {
        // MODS's 4K Dolby Vision 8.1 + Atmos on the Chromecast (no DV on its screen, E-AC3 JOC sent on): 4K, HDR, Atmos
        assertEquals(listOf("4K", "HDR", "ATMOS"), Labels.of(3840, 1600, "video/hevc", "dvhe.08.06", 6, "OMX.amlogic.hevc.decoder.awesome2", "audio/eac3-joc", 6, "", false, false))
        // the same on a TV with a Dolby Vision decoder: one mark VISION·ATMOS
        assertEquals(listOf("4K", "DV", "ATMOS"), Labels.of(3840, 2160, "video/dolby-vision", "dvhe.08.06", 6, "OMX.amlogic.dolby.vision.decoder", "audio/eac3-joc", 6, "", false, true))
        // a Dolby Vision 5 film on the Chromecast: its decoder reads it, the television without Dolby Vision gets HDR10
        assertEquals(listOf("4K", "HDR"), Labels.of(3840, 2160, "video/dolby-vision", "dvhe.05.06", -1, "c2.amlogic.dolby-vision.dvhe.decoder", "audio/mp4a-latm", 2, "x", false, false))
        // Atmos decoded here is only 5.1; 1080p SDR is HD; a cinema copy gets TS first
        assertEquals(listOf("TS", "HD", "5.1"), Labels.of(1920, 1080, "video/avc", "avc1.640028", 3, "c2.amlogic.avc.decoder", "audio/eac3-joc", 6, "ffmpeg", true, false))
        assertEquals(listOf("HD", "7.1"), Labels.of(1280, 720, "video/avc", "", -1, "x", "audio/true-hd", 8, "ffmpeg", false, false))
        assertEquals(emptyList<String>(), Labels.of(720, 400, "video/avc", "", -1, "x", "audio/mp4a-latm", 2, "c2.android.aac.decoder", false, false))
    }
    @Test fun enhanceOnlyWhereSafe() {
        val avc = "video/avc"; val hevc = "video/hevc"
        assertEquals(null, Enhance.refuse(avc, "avc1.640028", 1920, 1080, 3, false, true))
        assertEquals(null, Enhance.refuse(avc, null, 1280, 720, -1, false, true))
        assertEquals(null, Enhance.refuse(hevc, null, 1920, 800, 3, false, true))
        assertEquals("protected (DRM)", Enhance.refuse(avc, null, 1920, 1080, 3, true, true))
        assertEquals("not the TV's decoder", Enhance.refuse(avc, null, 1920, 1080, 3, false, false))
        assertEquals("Dolby Vision", Enhance.refuse("video/dolby-vision", null, 1920, 1080, 6, false, true))
        assertEquals("Dolby Vision", Enhance.refuse(hevc, "dvhe.08.06", 1920, 1080, 6, false, true))
        assertEquals("HDR", Enhance.refuse(hevc, null, 1920, 1080, 6, false, true))
        assertEquals("HDR", Enhance.refuse(hevc, null, 1920, 1080, 7, false, true))
        assertEquals("10-bit, maybe HDR", Enhance.refuse(hevc, "hvc1.2.4.L150", 1920, 1080, -1, false, true))
        assertEquals("bigger than Full HD", Enhance.refuse(avc, null, 3840, 1600, 3, false, true))
        assertEquals("size unknown", Enhance.refuse(avc, null, -1, -1, 3, false, true))
        assertEquals("1080p60", Enhance.kind(1920, 1080, 60f)); assertEquals("1080p30", Enhance.kind(1920, 800, 23.976f))
        assertEquals("720p30", Enhance.kind(1280, 720, -1f)); assertEquals("576p30", Enhance.kind(720, 576, 25f))
        assertEquals(0f, Enhance.look(Enhance.OFF).sharp); assertTrue(Enhance.look(Enhance.HIGH).sharp > Enhance.look(Enhance.LOW).sharp)
        assertEquals(0f, Enhance.look(Enhance.LOW).pop); assertEquals("Off", Enhance.name(3, false))
    }
    @Test fun keptDubLanguage() {
        assertEquals("ru", Dub.guessLang("MVO [NewStudio] 5.1"))
        assertEquals("ru", Dub.guessLang("Дубляж"))
        assertEquals("en", Dub.guessLang("English 5.1"))
        assertEquals(null, Dub.guessLang("Track 2"))
        assertTrue(Dub.withSubs("English 5.1 with subtitles")); assertTrue(!Dub.withSubs("Russian"))
    }
    @Test fun ukrainianSound() {
        assertTrue(Dub.ukrainian("Украинский · MVO"))
        assertTrue(Dub.ukrainian("ukr DVO [Postmodern]"))
        assertTrue(Dub.ukrainian("Track 3", "uk"))
        assertTrue(Dub.ukrainian("UA dub"))
        assertTrue(!Dub.ukrainian("rus MVO [NewStudio]", "ru"))
        assertTrue(!Dub.ukrainian("English 5.1", "en"))
        assertTrue(!Dub.ukrainian("Quality 4K"))
    }
    @Test fun honestPicture() {
        assertEquals("Dolby Vision file 8 → on screen HDR10 (this TV has no Dolby Vision)", Honest.picture("video/dolby-vision", "dvhe.08.06", 6, "c2.amlogic.hevc.decoder", false, false))
        assertEquals("on screen: Dolby Vision", Honest.picture("video/dolby-vision", "dvhe.08.06", 6, "c2.amlogic.dolby-vision.dvhe.decoder", true, false))
        assertTrue(Honest.picture("video/dolby-vision", "dvhe.05.06", -1, "c2.amlogic.hevc.decoder", false, false).contains("colours will be wrong"))
        assertEquals("Dolby Vision file 5 → on screen HDR10 (this TV has no Dolby Vision)", Honest.picture("video/dolby-vision", "dvhe.05.06", -1, "c2.amlogic.dolby-vision.dvhe.decoder", false, false))
        assertEquals("on screen: HDR10", Honest.picture("video/hevc", "hvc1.2.4.L153", 6, "c2.amlogic.hevc.decoder", false, false))
        assertEquals("on screen: SDR", Honest.picture("video/avc", "avc1.640028", 3, "c2.amlogic.avc.decoder", false, false))
    }
    @Test fun honestSound() {
        assertEquals("EAC3 5.1 sent to the TV as it is", Honest.sound("EAC3", 6, "", false))
        assertEquals("AAC 2.0 decoded here", Honest.sound("AAC", 2, "c2.android.aac.decoder", false))
    }
    @Test fun clock() { assertEquals("1:02:03", PlayerActivity.clock(3723000)); assertEquals("0:05", PlayerActivity.clock(5000)) }
}
