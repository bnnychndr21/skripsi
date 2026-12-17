package com.cafedejavu.qrisredirect

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var config: WebhookConfig
    private lateinit var tvPermissionStatus: TextView
    private lateinit var etWebhookUrl: EditText
    private lateinit var etWebhookSecret: EditText
    private lateinit var etTargetPackage: EditText
    private lateinit var etTestAmount: EditText
    private lateinit var tvLogs: TextView

    private val logReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            refreshLogs()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        config = WebhookConfig(this)

        tvPermissionStatus = findViewById(R.id.tvPermissionStatus)
        etWebhookUrl = findViewById(R.id.etWebhookUrl)
        etWebhookSecret = findViewById(R.id.etWebhookSecret)
        etTargetPackage = findViewById(R.id.etTargetPackage)
        etTestAmount = findViewById(R.id.etTestAmount)
        tvLogs = findViewById(R.id.tvLogs)

        etWebhookUrl.setText(config.webhookUrl)
        etWebhookSecret.setText(config.webhookSecret)
        etTargetPackage.setText(config.targetPackage)

        findViewById<Button>(R.id.btnOpenPermission).setOnClickListener {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }

        findViewById<Button>(R.id.btnSaveConfig).setOnClickListener {
            config.webhookUrl = etWebhookUrl.text.toString()
            config.webhookSecret = etWebhookSecret.text.toString()
            config.targetPackage = etTargetPackage.text.toString()
            Toast.makeText(this, "Konfigurasi disimpan", Toast.LENGTH_SHORT).show()
        }

        findViewById<Button>(R.id.btnTestWebhook).setOnClickListener {
            config.webhookUrl = etWebhookUrl.text.toString()
            config.webhookSecret = etWebhookSecret.text.toString()
            val amount = etTestAmount.text.toString().toLongOrNull() ?: 25000L
            WebhookSender.sendPaymentNotification(
                context = this,
                packageName = config.targetPackage,
                title = "Pembayaran QRIS Diterima",
                text = "Anda menerima pembayaran QRIS sebesar Rp $amount",
                amount = amount,
            )
            Toast.makeText(this, "Mengirim test webhook Rp $amount...", Toast.LENGTH_SHORT).show()
        }

        findViewById<Button>(R.id.btnClearLogs).setOnClickListener {
            config.clearLogs()
            refreshLogs()
        }
    }

    override fun onResume() {
        super.onResume()
        updatePermissionStatus()
        refreshLogs()

        val filter = IntentFilter(WebhookSender.ACTION_LOG_UPDATED)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(logReceiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(logReceiver, filter)
        }
    }

    override fun onPause() {
        super.onPause()
        unregisterReceiver(logReceiver)
    }

    private fun updatePermissionStatus() {
        val enabled = isNotificationServiceEnabled()
        tvPermissionStatus.text = if (enabled) {
            "Status Akses Notifikasi: AKTIF"
        } else {
            "Status Akses Notifikasi: BELUM AKTIF (klik tombol di bawah)"
        }
    }

    private fun isNotificationServiceEnabled(): Boolean {
        val cn = ComponentName(this, GopayNotificationListenerService::class.java)
        val flat = Settings.Secure.getString(contentResolver, "enabled_notification_listeners") ?: return false
        return flat.split(":").any { it.equals(cn.flattenToString(), ignoreCase = true) }
    }

    private fun refreshLogs() {
        val logs = config.getLogs()
        tvLogs.text = if (logs.isBlank()) "Belum ada log notifikasi." else logs
    }
}
