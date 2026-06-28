import json

def normalize_message(topic: str, raw_payload: str) -> dict:
    payload = json.loads(raw_payload)
    metrics = payload.get("metrics", {})

    return {
        "deviceId": payload["device_id"],
        "topic": topic,
        "measuredAt": payload["timestamp"],
        "rctBaselineOhm": metrics.get("Rct_baseline_ohm"),
        "rctMeasuredOhm": metrics.get("Rct_measured_ohm"),
        "deltaRctPercent": metrics.get("delta_Rct_percent"),
        "concentrationCfuMl": metrics.get("concentration_cfu_ml"),
        "lodCfuMl": metrics.get("lod_cfu_ml"),
        "payload": payload,
    }
