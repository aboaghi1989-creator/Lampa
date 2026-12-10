package app.lampan.player

import android.app.Application

class App : Application() {
    override fun onCreate() { super.onCreate(); Report.keep(this); Report.start() }
}
