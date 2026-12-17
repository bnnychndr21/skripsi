package com.cafedejavu.qrisredirect

import android.app.Notification
import android.content.Intent
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class GopayNotificationListenerService : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        sbn ?: return
        val packageName = sbn.packageName ?: return
        val config = WebhookConfig(this)

        val allowedPackages = config.targetPackage
            .split(",")
            .map { it.trim() }
            .filter { it.isNotEmpty() }

        if (allowedPackages.isNotEmpty() && packageName !in allowedPackages) {
            return
        }

        val extras = sbn.notification.extras
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
        val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString().orEmpty()
        val combined = listOf(title, bigText, text).filter { it.isNotBlank() }.joinToString(" ")

        if (combined.isBlank()) return

        val amount = parseRupiahAmount(combined)
        if (amount == null || amount <= 0L) {
            config.appendLog("Diabaikan ($packageName): nominal tidak ditemukan -> $combined")
            sendBroadcast(Intent(WebhookSender.ACTION_LOG_UPDATED).setPackage(this.packageName))
            return
        }

        val lower = combined.lowercase()
        val isPaymentKeyword = listOf(
            "pembayaran",
            "diterima",
            "qris",
            "berhasil",
            "masuk",
            "payment",
            "received",
            "rp",
            "idr",
        ).any { lower.contains(it) }

        if (!isPaymentKeyword) return

        config.appendLog("Terdeteksi ($packageName): Rp $amount | $combined")
        WebhookSender.sendPaymentNotification(
            context = this,
            packageName = packageName,
            title = title,
            text = bigText.ifBlank { text },
            amount = amount,
        )
    }

    companion object {
        private val AMOUNT_REGEX = Regex("""(?:rp|idr)\.?\s*([0-9][0-9.,]*)""", RegexOption.IGNORE_CASE)

        fun parseRupiahAmount(text: String): Long? {
            val match = AMOUNT_REGEX.find(text) ?: return null
            val digits = match.groupValues[1].replace(Regex("[^0-9]"), "")
            return digits.toLongOrNull()
        }
    }
}
