package com.cafedejavu.qrisredirect

import android.content.Context
import android.content.Intent
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.util.concurrent.Executors

object WebhookSender {

    const val ACTION_LOG_UPDATED = "com.cafedejavu.qrisredirect.LOG_UPDATED"
    private val executor = Executors.newSingleThreadExecutor()

    fun sendPaymentNotification(
        context: Context,
        packageName: String,
        title: String,
        text: String,
        amount: Long,
    ) {
        val appContext = context.applicationContext
        val config = WebhookConfig(appContext)
        val endpoint = config.webhookUrl
        val secret = config.webhookSecret

        executor.execute {
            var connection: HttpURLConnection? = null
            try {
                val url = URL(endpoint)
                connection = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 10_000
                    readTimeout = 10_000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json; charset=UTF-8")
                    setRequestProperty("Accept", "application/json")
                    if (secret.isNotEmpty()) {
                        setRequestProperty("X-Qris-Webhook-Secret", secret)
                    }
                }

                val payload = JSONObject().apply {
                    put("package_name", packageName)
                    put("title", title)
                    put("text", text)
                    put("amount", amount)
                    put("received_at", Instant.now().toString())
                }

                OutputStreamWriter(connection.outputStream, Charsets.UTF_8).use { writer ->
                    writer.write(payload.toString())
                    writer.flush()
                }

                val code = connection.responseCode
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val body = stream?.let {
                    BufferedReader(InputStreamReader(it, Charsets.UTF_8)).use { reader -> reader.readText() }
                } ?: ""

                config.appendLog("POST Rp $amount -> HTTP $code $body")
            } catch (e: Exception) {
                config.appendLog("ERROR Rp $amount -> ${e.javaClass.simpleName}: ${e.message}")
            } finally {
                connection?.disconnect()
                appContext.sendBroadcast(Intent(ACTION_LOG_UPDATED).setPackage(appContext.packageName))
            }
        }
    }
}
