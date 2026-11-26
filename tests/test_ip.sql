SELECT
    ip.id,
    ip.ip,
    MAX(history.checked_at) AS last_checked
FROM ip
LEFT JOIN history GROUP BY ip.id, ip.ip
    ON ip.id = history.ip_id;