const output = document.getElementById('output');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const clearBtn = document.getElementById('clearBtn');
const languageSelect = document.getElementById('languageSelect');
const status = document.getElementById('status');

let recorder;
let audioStream;
let audioChunks = [];

stopBtn.disabled = true;

function setStatus(message) {
    status.textContent = message;
}

startBtn.addEventListener('click', async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        setStatus('Microphone recording is not supported in this browser.');
        return;
    }

    startBtn.disabled = true;
    setStatus('Requesting microphone access...');

    try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const preferredTypes = [
            'audio/webm;codecs=opus',
            'audio/ogg;codecs=opus',
            'audio/mp4',
        ];
        const mimeType = preferredTypes.find(type =>
            MediaRecorder.isTypeSupported(type)
        );

        recorder = new MediaRecorder(
            audioStream,
            mimeType ? { mimeType } : undefined
        );
        audioChunks = [];
        recorder.addEventListener('dataavailable', event => {
            if (event.data.size > 0) {
                audioChunks.push(event.data);
            }
        });
        recorder.addEventListener('stop', async () => {
            stopBtn.disabled = true;
            audioStream.getTracks().forEach(track => track.stop());
            setStatus('Transcribing audio...');

            try {
                const audioBlob = new Blob(audioChunks, {
                    type: recorder.mimeType || audioChunks[0]?.type || 'audio/webm',
                });
                if (audioBlob.size === 0) {
                    throw new Error('No audio was recorded. Try recording again.');
                }

                const formData = new FormData();
                formData.append('audio', audioBlob, 'recording');
                formData.append('language', languageSelect.value.split('-')[0]);

                const response = await fetch('/transcribe', {
                    method: 'POST',
                    body: formData,
                });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.error || 'Transcription failed.');
                }

                if (result.text) {
                    output.value += `${output.value ? '\n' : ''}${result.text}`;
                }
                setStatus('Transcription complete.');
            } catch (error) {
                setStatus(error.message || 'Unable to transcribe the recording.');
            } finally {
                startBtn.disabled = false;
                recorder = null;
                audioStream = null;
                audioChunks = [];
            }
        });

        recorder.start();
        stopBtn.disabled = false;
        setStatus('Recording... Press Stop Listening when finished.');
    } catch (error) {
        if (audioStream) {
            audioStream.getTracks().forEach(track => track.stop());
            audioStream = null;
        }
        startBtn.disabled = false;
        setStatus(error.message || 'Unable to access the microphone.');
    }
});

stopBtn.addEventListener('click', () => {
    if (recorder?.state === 'recording') {
        recorder.stop();
        setStatus('Finishing recording...');
    }
});

clearBtn.addEventListener('click', () => {
    output.value = '';
});