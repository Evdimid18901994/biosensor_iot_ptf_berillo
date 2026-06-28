from paho.mqtt import client as mqtt
from app.config import MQTT_HOST, MQTT_PORT, MQTT_TOPIC, KAFKA_TOPIC
from app.kafka_producer import publish
from app.processor import normalize_message

def on_connect(client, userdata, flags, rc):
    print(f"[mqtt-bridge] connected rc={rc}", flush=True)
    client.subscribe(MQTT_TOPIC, qos=1)
    print(f"[mqtt-bridge] subscribed to {MQTT_TOPIC}", flush=True)

def on_message(client, userdata, msg):
    try:
        raw = msg.payload.decode("utf-8")
        event = normalize_message(msg.topic, raw)
        publish(KAFKA_TOPIC, event)
        print(f"[mqtt-bridge] forwarded {event['deviceId']} from {msg.topic}", flush=True)
    except Exception as e:
        print(f"[mqtt-bridge] error: {e}", flush=True)

def main():
    client = mqtt.Client(client_id="mqtt-bridge")
    client.on_connect = on_connect
    client.on_message = on_message
    client.connect(MQTT_HOST, MQTT_PORT, 60)
    client.loop_forever()

if __name__ == "__main__":
    main()
