import json
from confluent_kafka import Consumer
from app.config import KAFKA_BOOTSTRAP_SERVERS, KAFKA_TOPIC, KAFKA_GROUP_ID
from app.db import insert_telemetry


def main():
    consumer = Consumer({
        "bootstrap.servers": KAFKA_BOOTSTRAP_SERVERS,
        "group.id": KAFKA_GROUP_ID,
        "auto.offset.reset": "earliest",
    })

    consumer.subscribe([KAFKA_TOPIC])

    print(f"[telemetry-consumer] listening {KAFKA_TOPIC}", flush=True)

    try:
        while True:
            msg = consumer.poll(1.0)

            if msg is None:
                continue

            if msg.error():
                print(f"[telemetry-consumer] kafka error: {msg.error()}", flush=True)
                continue

            event = json.loads(msg.value().decode("utf-8"))
            if insert_telemetry(event):
                print(f"[telemetry-consumer] inserted {event['deviceId']}", flush=True)

    finally:
        consumer.close()


if __name__ == "__main__":
    main()
