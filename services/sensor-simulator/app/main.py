import json
import time
import random
from datetime import datetime
from paho.mqtt import client as mqtt

MQTT_HOST = "mosquitto"
MQTT_PORT = 1883

def generate_data(device_id):
    baseline = random.randint(10000, 15000)
    lod = 200
    concentration = random.randint(50, 10000)
    # A larger target concentration produces a larger impedance response.
    delta_percent = round(concentration / random.uniform(85.0, 100.0), 2)
    measured = round(baseline * (1 + delta_percent / 100), 2)

    return {
        "device_id": device_id,
        "timestamp": datetime.utcnow().isoformat(),
        "metrics": {
            "Rct_baseline_ohm": baseline,
            "Rct_measured_ohm": measured,
            "delta_Rct_percent": delta_percent,
            "concentration_cfu_ml": concentration,
            "lod_cfu_ml": lod
        }
    }

def main():
    print("sensor simulator started", flush=True)

    client = mqtt.Client()
    client.connect(MQTT_HOST, MQTT_PORT, 60)

    devices = [
        "mip-salmonella",
        "mip-e-coli",
        "mip-listeria",
        "mip-staphylococcus",
        "mip-campylobacter",
        "mip-vibrio",
    ]

    while True:
        for d in devices:
            topic = f"biosensor/nodes/{d}/telemetry"
            payload = generate_data(d)
            client.publish(topic, json.dumps(payload))
            print(f"sent {d} -> {topic}", flush=True)
        time.sleep(5)

if __name__ == "__main__":
    main()
