import { useState } from "react";
import { addBild } from './api.js'
import { getToken } from './Helpers/auth.js'
import { buildUploadAttr } from './Helpers/bildAttr.js'
import { compressImageFile } from './Helpers/compressImage.js'

const API_URL = import.meta.env.VITE_API_URL || "http://192.168.8.171:5000";

function UploadButton({ arendeID, onUploaded }) {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) return alert("Please select a file");

    setStatus("Komprimerar...");
    const uploadFile = await compressImageFile(file);

    setStatus("Requesting upload URL...");
    
    // Step 1: Ask backend for a presigned URL
    const res = await fetch(`${API_URL}/api/upload-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
        "Authorization": `Bearer ${await getToken()}`
       },
      body: JSON.stringify({ arendeID: arendeID, fileType: uploadFile.type })
    });
    if (!res.ok) {
    setStatus("Failed to get upload URL");
    return;
  }
    const { uploadUrl, key } = await res.json();

    setStatus("Uploading...");

    // Step 2: Upload directly to Cloudflare R2
    const uploadRes = await fetch(uploadUrl, {
      method: "PUT",
      body: uploadFile,
      headers: {
        "Content-Type": uploadFile.type
      }
    });

    if (uploadRes.ok) {
      setStatus("Upload successful!");
      console.log("Stored key:", key); // Save key in your DB if needed
      const newBild = await addBild({
        arendeID: arendeID,
        key: key,
        attr: buildUploadAttr(),
      })
      setFile(null);
      if (onUploaded) {
        onUploaded(newBild);
      }
    } else {
      setStatus("Upload failed");
    }
  };

  return (
    <div className="upload-button">
      <input type="file" accept="image/*,.heic,.pdf" onChange={handleFileChange} />
      <button type="button" onClick={handleUpload}>Ladda upp</button>
      <p>{status}</p>
    </div>
  );
}

export default UploadButton;
