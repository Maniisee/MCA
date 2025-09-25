from flask import Flask, request, send_file
import qrcode
import io

app = Flask(__name__)

@app.route('/generate-qr', methods=['POST'])
def generate_qr():
    data = request.json.get('data')
    if not data:
        return {'error': 'No data provided'}, 400

    img = qrcode.make(data)
    buf = io.BytesIO()
    img.save(buf, format='PNG')
    buf.seek(0)
    return send_file(buf, mimetype='image/png')

if __name__ == '__main__':
    app.run(port=5000)
    