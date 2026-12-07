from flask import Flask, request, jsonify, send_from_directory
import whisper
import tempfile
import os

app = Flask(__name__)

model = whisper.load_model("base")

@app.route('/')
def index():
    return send_from_directory(app.root_path, 'index.html')

@app.route('/<path:filename>')
def static_files(filename):
    if filename not in {"script.js", "styles.css"}:
        return jsonify({"error": "Not found"}), 404
    return send_from_directory(app.root_path, filename)

@app.route('/transcribe', methods=['POST'])
def transcribe():
    audio = request.files.get('audio')
    if audio is None or not audio.filename:
        return jsonify({"error": "Missing audio file"}), 400

    audio_type = audio.mimetype.split(';', 1)[0].lower()
    suffixes = {
        "audio/webm": ".webm",
        "audio/ogg": ".ogg",
        "audio/mp4": ".mp4",
        "audio/wav": ".wav",
    }
    suffix = suffixes.get(audio_type)
    if suffix is None:
        return jsonify({"error": "Unsupported audio format"}), 415

    language = request.form.get("language") or None
    if language and language not in whisper.tokenizer.LANGUAGES:
        return jsonify({"error": "Unsupported language"}), 400

    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temp:
            temp_path = temp.name
            audio.save(temp)

        if os.path.getsize(temp_path) == 0:
            return jsonify({"error": "The recorded audio is empty"}), 400

        result = model.transcribe(temp_path, language=language)
    finally:
        if temp_path:
            os.unlink(temp_path)

    return jsonify({
        "language": result["language"],
        "text": result["text"]
    })

if __name__ == "__main__":
    app.run(debug=True)