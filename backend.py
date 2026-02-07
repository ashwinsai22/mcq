from flask import Flask, request, jsonify
from flask_cors import CORS
import json, os

app = Flask(__name__)
CORS(app)  # 👈 THIS LINE FIXES EVERYTHING

FILE = "progress.json"

@app.route("/save", methods=["POST"])
def save():
    with open(FILE, "w") as f:
        json.dump(request.json, f)
    return {"status": "saved"}

@app.route("/load", methods=["GET"])
def load():
    if not os.path.exists(FILE):
        return jsonify({})
    with open(FILE) as f:
        return jsonify(json.load(f))

if __name__ == "__main__":
    app.run(port=5000, debug=True)
