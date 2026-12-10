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
    @Test fun report() {
        Report.set("abcdefgh1", """{"state":"end"}""")
        assertEquals("""{"state":"end"}""", Report.answer("GET /r/abcdefgh1?x=1 HTTP/1.1"))
        assertEquals("""{"state":"none"}""", Report.answer("GET /r/other HTTP/1.1")); assertEquals("""{"state":"none"}""", Report.answer(""))
    }
    @Test fun clock() { assertEquals("1:02:03", PlayerActivity.clock(3723000)); assertEquals("0:05", PlayerActivity.clock(5000)) }
}
