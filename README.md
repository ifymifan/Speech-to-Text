# Speech-to-Text

A Flask web app that records speech from your microphone and transcribes it with OpenAI Whisper.

## Requirements

- Python
- FFmpeg
- A browser with microphone and `MediaRecorder` support

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Install FFmpeg separately using your operating system's package manager. Open
<http://127.0.0.1:5000>, allow microphone access, choose a language, then click
**Start Listening** and **Stop Listening**. The recording is sent to Whisper
when you stop, and the transcript appears in the text box. The first run
downloads the Whisper base model.
