import json
import psycopg2
from app.config import (
    POSTGRES_HOST,
    POSTGRES_PORT,
    POSTGRES_DB,
    POSTGRES_USER,
    POSTGRES_PASSWORD,
)


def get_connection():
    return psycopg2.connect(
        host=POSTGRES_HOST,
        port=POSTGRES_PORT,
        dbname=POSTGRES_DB,
        user=POSTGRES_USER,
        password=POSTGRES_PASSWORD,
    )


def insert_telemetry(event: dict) -> bool:
    conn = get_connection()

    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT id FROM devices WHERE id = %s AND water_body_id IS NOT NULL",
                    (event["deviceId"],),
                )
                if cur.fetchone() is None:
                    print(
                        f"[telemetry-consumer] skipped {event['deviceId']}: not registered or no water body assigned",
                        flush=True,
                    )
                    return False

                cur.execute(
                    """
                    insert into biosensor_telemetry (
                        device_id,
                        topic,
                        ts,
                        rct_baseline_ohm,
                        rct_measured_ohm,
                        delta_rct_percent,
                        concentration_cfu_ml,
                        lod_cfu_ml,
                        payload
                    )
                    values (%s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb)
                    """,
                    (
                        event["deviceId"],
                        event["topic"],
                        event["measuredAt"],
                        event.get("rctBaselineOhm"),
                        event.get("rctMeasuredOhm"),
                        event.get("deltaRctPercent"),
                        event.get("concentrationCfuMl"),
                        event.get("lodCfuMl"),
                        json.dumps(event["payload"]),
                    ),
                )
                return True
    finally:
        conn.close()
