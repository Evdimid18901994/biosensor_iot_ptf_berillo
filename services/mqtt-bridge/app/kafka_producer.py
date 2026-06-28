import json
from confluent_kafka import Producer
from app.config import KAFKA_BOOTSTRAP_SERVERS

producer = Producer({
    "bootstrap.servers": KAFKA_BOOTSTRAP_SERVERS,
    "acks": "all",
})

def publish(topic: str, payload: dict) -> None:
    producer.produce(
        topic,
        key=payload["deviceId"].encode("utf-8"),
        value=json.dumps(payload).encode("utf-8"),
    )
    producer.poll(0)
