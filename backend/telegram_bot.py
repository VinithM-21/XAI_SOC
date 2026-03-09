import asyncio
from telegram import Bot
from telegram.error import TelegramError
from config import TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_ALERT_THRESHOLD
from typing import Dict
import threading

class TelegramNotifier:
    def __init__(self):
        self.bot_token = TELEGRAM_BOT_TOKEN
        self.chat_id = TELEGRAM_CHAT_ID
        self.bot = None
        self.is_enabled = bool(self.bot_token and self.chat_id)

        if self.is_enabled:
            try:
                self.bot = Bot(token=self.bot_token)
                print("Telegram bot initialized successfully")
            except Exception as e:
                print(f"Failed to initialize Telegram bot: {e}")
                self.is_enabled = False
        else:
            print("Telegram bot not configured (missing token or chat ID)")

    def should_notify(self, severity: str) -> bool:
        if not self.is_enabled:
            return False

        severity_levels = ['Low', 'Medium', 'High', 'Critical']
        threshold_index = severity_levels.index(TELEGRAM_ALERT_THRESHOLD)
        severity_index = severity_levels.index(severity)

        return severity_index >= threshold_index

    def format_alert_message(self, alert: Dict) -> str:
        severity_emoji = {
            'Critical': '🚨',
            'High': '⚠️',
            'Medium': '⚡',
            'Low': 'ℹ️'
        }

        emoji = severity_emoji.get(alert['severity'], '•')

        message_parts = [
            f"{emoji} *SECURITY ALERT* {emoji}",
            "",
            f"*Severity:* {alert['severity']}",
            f"*Attack Type:* {alert['attack_type']}",
            f"*Timestamp:* {alert['timestamp']}",
            "",
            f"*Source IP:* `{alert['source_ip']}`",
            f"*Destination IP:* `{alert['destination_ip']}`",
            f"*Protocol:* {alert['protocol']}",
            "",
            f"*Confidence:* {alert['confidence_score']:.2%}",
        ]

        if alert.get('is_anomaly'):
            message_parts.append(f"*Anomaly Score:* {alert.get('anomaly_score', 0):.4f}")
            message_parts.append("*⚠️ Unknown Attack Pattern Detected*")

        if alert.get('shap_explanation', {}).get('top_features'):
            message_parts.append("")
            message_parts.append("*Key Indicators:*")
            for feature, data in list(alert['shap_explanation']['top_features'].items())[:3]:
                feature_display = feature.replace('_', ' ').title()
                message_parts.append(f"• {feature_display}: {data['feature_value']:.2f}")

        if alert.get('recommended_action'):
            message_parts.append("")
            message_parts.append("*Recommended Action:*")
            message_parts.append(alert['recommended_action'])

        return "\n".join(message_parts)

    async def _send_message_async(self, message: str):
        try:
            await self.bot.send_message(
                chat_id=self.chat_id,
                text=message,
                parse_mode='Markdown'
            )
            return True
        except TelegramError as e:
            print(f"Error sending Telegram message: {e}")
            return False

    def send_alert(self, alert: Dict) -> bool:
        if not self.should_notify(alert['severity']):
            return False

        try:
            message = self.format_alert_message(alert)

            def run_async():
                try:
                    loop = asyncio.new_event_loop()
                    asyncio.set_event_loop(loop)
                    result = loop.run_until_complete(self._send_message_async(message))
                    loop.close()
                    return result
                except Exception as e:
                    print(f"Error in async execution: {e}")
                    return False

            thread = threading.Thread(target=run_async, daemon=True)
            thread.start()
            thread.join(timeout=5)

            print(f"Telegram alert sent for {alert['attack_type']} ({alert['severity']})")
            return True

        except Exception as e:
            print(f"Error sending Telegram alert: {e}")
            return False

    def test_connection(self) -> bool:
        if not self.is_enabled:
            print("Telegram bot not enabled")
            return False

        try:
            async def test():
                return await self.bot.send_message(
                    chat_id=self.chat_id,
                    text="🔔 SOC Threat Detection System - Connection Test Successful"
                )

            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            result = loop.run_until_complete(test())
            loop.close()

            print("Telegram connection test successful")
            return True
        except Exception as e:
            print(f"Telegram connection test failed: {e}")
            return False
