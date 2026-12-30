# Restarts the chat bot containers for /g2admin (see restarter.py).
FROM python:3.12-slim
COPY restarter.py /restarter.py
# Runs as nobody; compose adds the group that owns the Docker socket.
USER 65534:65534
CMD ["python", "-u", "/restarter.py"]
