package com.cafedejavu.qrisredirect

import android.content.Context
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class WebhookConfig(context: Context) {

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    var webhookUrl: String
        get() = prefs.getString(KEY_WEBHOOK_URL, DEFAULT_WEBHOOK_URL) ?: DEFAULT_WEBHOOK_URL
        set(value) = prefs.edit().putString(KEY_WEBHOOK_URL, value.trim()).apply()

    var webhookSecret: String
        get() = prefs.getString(KEY_WEBHOOK_SECRET, DEFAULT_WEBHOOK_SECRET) ?: DEFAULT_WEBHOOK_SECRET
        set(value) = prefs.edit().putString(KEY_WEBHOOK_SECRET, value.trim()).apply()

    var targetPackage: String
        get() = prefs.getString(KEY_TARGET_PACKAGE, DEFAULT_TARGET_PACKAGE) ?: DEFAULT_TARGET_PACKAGE
        set(value) = prefs.edit().putString(KEY_TARGET_PACKAGE, value.trim()).apply()

    fun appendLog(message: String) {
        val timestamp = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
        val current = getLogs()
        val updated = ("[$timestamp] $message\n$current")
            .lines()
            .take(40)
            .joinToString("\n")
        prefs.edit().putString(KEY_LOGS, updated).apply()
    }

    fun getLogs(): String = prefs.getString(KEY_LOGS, "") ?: ""

    fun clearLogs() {
        prefs.edit().remove(KEY_LOGS).apply()
    }

    companion object {
        private const val PREFS_NAME = "qris_redirect_prefs"
        private const val KEY_WEBHOOK_URL = "webhook_url"
        private const val KEY_WEBHOOK_SECRET = "webhook_secret"
        private const val KEY_TARGET_PACKAGE = "target_package"
        private const val KEY_LOGS = "logs"

        const val DEFAULT_WEBHOOK_URL = "https://dejavu.lingkara.my.id/api/qris/webhook"
        const val DEFAULT_WEBHOOK_SECRET = "dejavu-qris-secret-2026"
        const val DEFAULT_TARGET_PACKAGE = "com.gojek.merchant"
    }
}
