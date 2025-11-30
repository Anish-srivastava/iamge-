import React, { useState } from 'react';
import axios from 'axios';
import './index.css';

const App = () => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [refinePrompt, setRefinePrompt] = useState('');
  const [refineLoading, setRefineLoading] = useState(false);
  const [refinedImage, setRefinedImage] = useState(null);
  const [showRefineInput, setShowRefineInput] = useState(false);
  const [finalSelectedImage, setFinalSelectedImage] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    setLoading(true);
    setError('');
    setResponse(null);

    try {
      const result = await axios.post('http://localhost:5000/api/generate', {
        prompt: prompt.trim()
      });

      setResponse(result.data);
    } catch (err) {
      console.error('API Error:', err);
      if (err.response) {
        setError(err.response.data.error || 'An error occurred while generating response');
      } else if (err.request) {
        setError('Unable to connect to server. Please make sure the backend is running.');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setPrompt('');
    setResponse(null);
    setError('');
    setSelectedImage(null);
    setRefinePrompt('');
    setRefinedImage(null);
    setShowRefineInput(false);
    setFinalSelectedImage(null);
    setUploadStatus('');
    setUploadLoading(false);
  };

  const handleRefineImage = async () => {
    if (!selectedImage || !refinePrompt.trim()) {
      setError('Please select an image and enter a refinement prompt');
      return;
    }

    setRefineLoading(true);
    setError('');

    try {
      const result = await axios.post('http://localhost:5000/api/refine', {
        baseImageUrl: selectedImage,
        refinePrompt: refinePrompt.trim()
      });

      setRefinedImage(result.data.refinedImage);
      setShowRefineInput(false); // Hide refine input after successful refinement
    } catch (err) {
      console.error('Refine API Error:', err);
      if (err.response) {
        setError(err.response.data.error || 'An error occurred while refining image');
      } else if (err.request) {
        setError('Unable to connect to server. Please make sure the backend is running.');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setRefineLoading(false);
    }
  };

  const handleEditImage = () => {
    setShowRefineInput(true);
    setError('');
  };

  const handleApproveImage = () => {
    setFinalSelectedImage(selectedImage);
    setSelectedImage(null); // Clear selection after approval
    setShowRefineInput(false);
  };

  const handleImageSelect = (imageUrl) => {
    setSelectedImage(imageUrl);
    setShowRefineInput(false);
    setError('');
  };

  const handleUpload = async (platform) => {
    if (!finalSelectedImage) {
      setError('No final image selected for upload');
      return;
    }

    setUploadLoading(true);
    setUploadStatus(`Uploading to ${platform.charAt(0).toUpperCase() + platform.slice(1)}...`);
    setError('');

    try {
      const result = await axios.post('http://localhost:5000/api/upload', {
        imageUrl: finalSelectedImage,
        platform: platform
      });

      if (result.data.success) {
        setUploadStatus('Upload successful!');
        setTimeout(() => setUploadStatus(''), 3000); // Clear success message after 3 seconds
      } else {
        setUploadStatus('');
        setError(result.data.message || 'Upload failed — please try again.');
      }
    } catch (err) {
      console.error('Upload API Error:', err);
      setUploadStatus('');
      
      let errorMessage = 'Upload failed — please try again.';
      
      if (err.response && err.response.data) {
        // Show specific backend error message
        errorMessage = err.response.data.message || errorMessage;
        if (err.response.data.error) {
          errorMessage += ` (${err.response.data.error})`;
        }
      } else if (err.request) {
        errorMessage = 'Unable to connect to server. Please make sure the backend is running.';
      }
      
      setError(errorMessage);
    } finally {
      setUploadLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <h1 className="title">AI Image Prompt Refiner</h1>
          <p className="subtitle">Transform basic prompts into detailed image generation prompts</p>
        </header>

        <form onSubmit={handleSubmit} className="form">
          <div className="input-section">
            <label htmlFor="prompt" className="label">
              Your Image Prompt
            </label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter your image prompt here... (e.g., 'a cat in space', 'sunset over mountains')"
              className="textarea"
              rows={4}
              disabled={loading}
            />
          </div>

          <div className="button-group">
            <button 
              type="submit" 
              className="generate-btn" 
              disabled={loading || !prompt.trim()}
            >
              {loading ? (
                <>
                  <div className="spinner"></div>
                  Refining...
                </>
              ) : (
                'Refine Prompt'
              )}
            </button>
            
            {(response || error) && (
              <button 
                type="button" 
                onClick={clearAll}
                className="clear-btn"
                disabled={loading}
              >
                Clear All
              </button>
            )}
          </div>
        </form>

        {error && (
          <div className="error-message">
            <div className="error-icon">⚠️</div>
            <p>{error}</p>
          </div>
        )}

        {response && (
          <div className="response-section">
            <div className="enhanced-prompt">
              <h3 className="section-title">Enhanced Image Prompt</h3>
              <div className="content-box">
                <div className="response-text">
                  {response.enhancedPrompt.split('\n').map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
                </div>
                <div className="copy-section">
                  <button 
                    onClick={() => navigator.clipboard.writeText(response.enhancedPrompt)}
                    className="copy-btn"
                  >
                    📋 Copy to Clipboard
                  </button>
                </div>
              </div>
            </div>

            <div className="generated-images">
              <h3 className="section-title">Generated Images</h3>
              {response.images && response.images.length > 0 ? (
                <div className="image-grid">
                  {response.images.map((imageUrl, index) => (
                    <div key={index} className="image-wrapper">
                      <div 
                        className={`image-container ${
                          selectedImage === imageUrl ? 'selected' : ''
                        } ${
                          finalSelectedImage === imageUrl ? 'approved' : ''
                        }`}
                        onClick={() => handleImageSelect(imageUrl)}
                      >
                        <img 
                          src={imageUrl} 
                          alt="Generated AI image" 
                          className="generated-image"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'block';
                          }}
                        />
                        <div className="image-error" style={{display: 'none'}}>
                          Failed to load image
                        </div>
                        {selectedImage === imageUrl && (
                          <div className="selected-indicator">
                            Selected
                          </div>
                        )}
                        {finalSelectedImage === imageUrl && (
                          <div className="approved-indicator">
                            ✓
                          </div>
                        )}
                      </div>
                      
                      {selectedImage === imageUrl && (
                        <div className="action-buttons">
                          <button 
                            onClick={handleEditImage}
                            className="edit-btn"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={handleApproveImage}
                            className="approve-btn"
                          >
                            Approve
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-images">
                  <p>No images generated.</p>
                </div>
              )}
            </div>

            {showRefineInput && (
              <div className="refine-section">
                <h3 className="section-title">Refine Selected Image</h3>
                <div className="content-box">
                  <div className="refine-input-section">
                    <label htmlFor="refinePrompt" className="label">
                      Refine / modify this image
                    </label>
                    <textarea
                      id="refinePrompt"
                      value={refinePrompt}
                      onChange={(e) => setRefinePrompt(e.target.value)}
                      placeholder="Enter changes you want to make... (e.g., 'make it more colorful', 'add a sunset background')"
                      className="textarea"
                      rows={3}
                      disabled={refineLoading}
                    />
                  </div>
                  
                  <button 
                    onClick={handleRefineImage}
                    className="refine-btn" 
                    disabled={refineLoading || !refinePrompt.trim()}
                  >
                    {refineLoading ? (
                      <>
                        <div className="spinner"></div>
                        Refining...
                      </>
                    ) : (
                      'Apply Changes'
                    )}
                  </button>
                </div>
              </div>
            )}

            {finalSelectedImage && (
              <div className="final-selection">
                <h3 className="section-title">Final Image Selected ✔</h3>
                <div className="content-box">
                  <div className="image-container final-image-container">
                    <img 
                      src={finalSelectedImage} 
                      alt="Final selected AI image" 
                      className="generated-image"
                    />
                  </div>
                </div>
                
                <div className="upload-section">
                  <h4 className="upload-title">Share your image:</h4>
                  <div className="upload-buttons">
                    <button 
                      onClick={() => handleUpload('instagram')}
                      className="upload-btn instagram-btn"
                      disabled={uploadLoading}
                    >
                      📷 Upload to Instagram
                    </button>
                    <button 
                      onClick={() => handleUpload('facebook')}
                      className="upload-btn facebook-btn"
                      disabled={uploadLoading}
                    >
                      👥 Upload to Facebook
                    </button>
                    <button 
                      onClick={() => {
                        setFinalSelectedImage(null);
                        setUploadStatus('');
                        setError('');
                      }}
                      className="upload-btn cancel-btn"
                      disabled={uploadLoading}
                    >
                      ❌ Cancel
                    </button>
                  </div>
                  
                  {uploadStatus && (
                    <div className="upload-status">
                      {uploadLoading && <div className="spinner"></div>}
                      <span>{uploadStatus}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {refinedImage && (
              <div className="refined-result">
                <h3 className="section-title">Refined Image</h3>
                <div className="content-box">
                  <div className="image-container refined-image-container">
                    <img 
                      src={refinedImage} 
                      alt="Refined AI image" 
                      className="generated-image"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <footer className="footer">
          <p>AI Image Prompt Refinement Tool - Powered by OpenAI GPT-4o-mini</p>
        </footer>
      </div>
    </div>
  );
};

export default App;