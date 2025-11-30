const express = require('express');
const cors = require('cors');
const path = require('path');
const { OpenAI } = require('openai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve the token helper page
app.get('/token-helper', (req, res) => {
  res.sendFile(path.join(__dirname, 'token-helper.html'));
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running!' });
});

// Main API endpoint
app.post('/api/generate', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API key not configured' });
    }

    // System prompt for image generation refinement
    const systemPrompt = `You are an expert LLM-based prompt refinement agent. Your goal is to take a raw or vague user prompt and transform it directly into a highly detailed, structured, and visually rich prompt suitable for AI image generation. You do not ask clarifying questions. You simply enhance, expand, and improve the user's prompt with professional-level detail suitable for tools like Midjourney, Stable Diffusion, or OpenAI Image models.

1. Read the user's raw prompt carefully.
2. Identify missing visual details such as setting, style, lighting, composition, colors, environment, and mood.
3. Expand and transform the prompt into a rich, cinematic, and highly descriptive format that image-generation models understand well.
4. Maintain the user's original intent while adding creative enhancements that improve the final output.
5. Structure the final enhanced prompt using visual components such as:
   - Subject
   - Environment / background
   - Artistic Style (digital art, cinematic, minimalistic, watercolor, hyperrealistic, etc.)
   - Lighting (soft light, golden hour, neon lighting, dramatic shadows, etc.)
   - Mood or tone
   - Camera details (lens type, angle, depth of field) — optional but recommended
6. Do not output explanations.
7. Do not output multiple versions.
8. Output only the final improved prompt as plain text, no formatting or wrappers.

Constraints:
- You must not ask clarifying questions.
- You must never output JSON.
- You must never provide internal thoughts.
- Only output the final refined prompt.`;

    const userInput = `<input>${prompt}</input>`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userInput
        }
      ],
      max_tokens: 800,
      temperature: 0.7,
    });

    const enhancedPrompt = response.choices[0].message.content.trim();

    console.log('Enhanced prompt generated:', enhancedPrompt);

    // Generate 3 images using the enhanced prompt
    console.log('Calling OpenAI Images API...');
    const imageResponse = await openai.images.generate({
      model: "dall-e-3",
      prompt: enhancedPrompt,
      n: 1,
      size: "1024x1024"
    });

    // Since DALL-E 3 only supports n=1, we'll make 3 separate calls
    const imagePromises = [];
    for (let i = 0; i < 3; i++) {
      imagePromises.push(
        openai.images.generate({
          model: "dall-e-3",
          prompt: enhancedPrompt,
          n: 1,
          size: "1024x1024"
        })
      );
    }

    const imageResponses = await Promise.all(imagePromises);
    
    // Extract image URLs
    const imageUrls = imageResponses.map(response => response.data[0].url);
    
    console.log('Generated', imageUrls.length, 'images successfully');

    // Return enhanced prompt and image URLs
    res.json({
      enhancedPrompt: enhancedPrompt,
      images: imageUrls
    });

  } catch (error) {
    console.error('OpenAI API Error:', error);
    
    if (error.code === 'insufficient_quota') {
      return res.status(402).json({ 
        error: 'OpenAI API quota exceeded. Please check your billing.' 
      });
    }
    
    if (error.code === 'invalid_api_key') {
      return res.status(401).json({ 
        error: 'Invalid OpenAI API key.' 
      });
    }

    // Handle image generation specific errors
    if (error.message && (error.message.includes('image') || error.message.includes('dalle'))) {
      console.error('Image generation failed:', error.message);
      return res.status(500).json({ 
        error: 'Failed to generate images. Please try again or modify your prompt.',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    
    console.error('General API error:', error.message);
    res.status(500).json({ 
      error: 'Failed to process request. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Image refinement endpoint
app.post('/api/refine', async (req, res) => {
  try {
    const { baseImageUrl, refinePrompt } = req.body;

    if (!baseImageUrl || !refinePrompt) {
      return res.status(400).json({ error: 'Base image URL and refine prompt are required' });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OpenAI API key not configured' });
    }

    // Combine prompts for refinement
    const combinedPrompt = `Modify the existing image described by: ${refinePrompt}`;
    
    console.log('Refining image with prompt:', combinedPrompt);

    // Generate refined image
    const imageResponse = await openai.images.generate({
      model: "dall-e-3",
      prompt: combinedPrompt,
      size: "1024x1024"
    });

    const refinedImageUrl = imageResponse.data[0].url;
    
    console.log('Generated refined image successfully');

    res.json({
      refinedImage: refinedImageUrl
    });

  } catch (error) {
    console.error('Image refinement error:', error);
    
    if (error.code === 'insufficient_quota') {
      return res.status(402).json({ 
        error: 'OpenAI API quota exceeded. Please check your billing.' 
      });
    }
    
    if (error.code === 'invalid_api_key') {
      return res.status(401).json({ 
        error: 'Invalid OpenAI API key.' 
      });
    }

    res.status(500).json({ 
      error: 'Failed to refine image. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Social media upload endpoint
app.post('/api/upload', async (req, res) => {
  try {
    console.log('Upload request received:', { body: req.body });
    
    const { imageUrl, platform } = req.body;

    // Validate request body
    if (!imageUrl) {
      console.error('Missing imageUrl in request');
      return res.status(400).json({ 
        success: false, 
        message: 'Image URL is required',
        error: 'imageUrl parameter missing'
      });
    }

    if (!platform) {
      console.error('Missing platform in request');
      return res.status(400).json({ 
        success: false, 
        message: 'Platform is required',
        error: 'platform parameter missing'
      });
    }

    const validPlatforms = ['instagram', 'facebook'];
    if (!validPlatforms.includes(platform)) {
      console.error('Invalid platform:', platform);
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid platform. Must be instagram or facebook',
        error: `Invalid platform: ${platform}`
      });
    }

    // Validate environment variables
    const requiredEnvVars = {
      instagram: ['INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_BUSINESS_ID'],
      facebook: ['FACEBOOK_PAGE_TOKEN', 'FACEBOOK_PAGE_ID']
    };

    const missingVars = requiredEnvVars[platform].filter(varName => !process.env[varName]);
    if (missingVars.length > 0) {
      console.error(`Missing environment variables for ${platform}:`, missingVars);
      return res.status(500).json({
        success: false,
        message: `${platform} upload not configured`,
        error: `Missing environment variables: ${missingVars.join(', ')}`
      });
    }

    console.log(`Starting upload to ${platform}`);

    let uploadResult;
    
    switch (platform) {
      case 'instagram':
        uploadResult = await uploadToInstagram(imageUrl);
        break;
      case 'facebook':
        uploadResult = await uploadToFacebook(imageUrl);
        break;
      default:
        throw new Error('Unsupported platform');
    }

    if (uploadResult.success) {
      console.log(`Upload to ${platform} completed successfully`);
      return res.json({
        success: true,
        message: `Uploaded to ${platform.charAt(0).toUpperCase() + platform.slice(1)}`
      });
    } else {
      console.error(`Upload to ${platform} failed:`, uploadResult.error);
      return res.status(500).json({
        success: false,
        message: 'Upload failed',
        error: uploadResult.error
      });
    }

  } catch (error) {
    console.error('UPLOAD ERROR:', error?.response?.data || error?.message || error);
    
    return res.status(500).json({ 
      success: false,
      message: 'Upload failed',
      error: error?.response?.data || error?.message || 'Unknown error'
    });
  }
});

// Instagram upload function using Facebook Graph API
async function uploadToInstagram(imageUrl) {
  try {
    const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
    const businessId = process.env.INSTAGRAM_BUSINESS_ID;
    
    console.log('Instagram upload - checking credentials');
    console.log('Access token present:', !!accessToken);
    console.log('Access token length:', accessToken ? accessToken.length : 0);
    console.log('Business ID present:', !!businessId);
    console.log('Business ID value:', businessId);
    
    if (!accessToken) {
      throw new Error('Instagram access token not configured');
    }
    
    if (!businessId) {
      throw new Error('Instagram business ID not configured');
    }

    // First, let's validate the token by checking if we can access the business account
    console.log('Validating Instagram access token...');
    const validateUrl = `https://graph.facebook.com/v18.0/${businessId}?fields=id,username&access_token=${accessToken}`;
    
    const validateResponse = await fetch(validateUrl);
    const validateData = await validateResponse.json();
    
    console.log('Token validation response:', validateData);
    
    if (validateData.error) {
      console.error('Token validation failed:', validateData.error);
      throw new Error(`Invalid Instagram token: ${validateData.error.message}`);
    }
    
    console.log('Token validated successfully for account:', validateData.username || validateData.id);

    // Step 1: Create media container
    console.log('Creating Instagram media container for URL:', imageUrl);
    
    const containerUrl = `https://graph.facebook.com/v18.0/${businessId}/media`;
    console.log('Container API URL:', containerUrl);
    
    // Create form data for the request
    const formData = new URLSearchParams();
    formData.append('image_url', imageUrl);
    formData.append('caption', 'Generated with AI Image Creator ✨ #AIGenerated #CreativeAI #DigitalArt');
    formData.append('access_token', accessToken);
    
    console.log('Container request parameters:', {
      image_url: imageUrl,
      caption: 'Generated with AI Image Creator ✨ #AIGenerated #CreativeAI #DigitalArt',
      access_token: accessToken ? 'Present' : 'Missing'
    });
    
    console.log("Sending request to create media container...");
    
    const containerResponse = await fetch(containerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString()
    });
    console.log('Container response status:', containerResponse.status, containerResponse.statusText);
    
    const responseText = await containerResponse.text();
    console.log('Raw response:', responseText);
    
    let containerData;
    try {
      containerData = JSON.parse(responseText);
    } catch (parseError) {
      console.error('Failed to parse response as JSON:', parseError.message);
      throw new Error(`Invalid response from Instagram API: ${responseText}`);
    }
    
    console.log('Container response data:', containerData);
    
    if (!containerData.id) {
      const errorMsg = containerData.error?.message || 'Failed to create media container';
      console.error('Container creation failed:', errorMsg);
      throw new Error(errorMsg);
    }

    console.log('Instagram media container created with ID:', containerData.id);

    // Step 2: Publish the media
    const publishUrl = `https://graph.facebook.com/v18.0/${businessId}/media_publish`;
    console.log('Publish API URL:', publishUrl);
    
    const publishFormData = new URLSearchParams();
    publishFormData.append('creation_id', containerData.id);
    publishFormData.append('access_token', accessToken);
    
    const publishResponse = await fetch(publishUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: publishFormData.toString()
    });

    const publishData = await publishResponse.json();
    console.log('Publish response:', publishData);
    
    if (!publishData.id) {
      const errorMsg = publishData.error?.message || 'Failed to publish media';
      console.error('Publishing failed:', errorMsg);
      throw new Error(errorMsg);
    }

    console.log('Instagram upload completed successfully with post ID:', publishData.id);
    return { success: true };
    
  } catch (error) {
    console.error('Instagram upload error:', error.message);
    console.error('Error stack:', error.stack);
    return { success: false, error: error.message };
  }
}

// Facebook upload function using Facebook Graph API
async function uploadToFacebook(imageUrl) {
  try {
    const pageToken = process.env.FACEBOOK_PAGE_TOKEN;
    const pageId = process.env.FACEBOOK_PAGE_ID;
    
    console.log('Facebook upload - checking credentials');
    console.log('Page token present:', !!pageToken);
    console.log('Page ID present:', !!pageId);
    
    if (!pageToken) {
      throw new Error('Facebook page token not configured');
    }
    
    if (!pageId) {
      throw new Error('Facebook page ID not configured');
    }

    console.log('Uploading to Facebook page with URL:', imageUrl);
    
    const uploadUrl = `https://graph.facebook.com/v18.0/${pageId}/photos`;
    console.log('Upload API URL:', uploadUrl);
    
    const formData = new URLSearchParams();
    formData.append('url', imageUrl);
    formData.append('message', 'Check out this amazing AI-generated image! ✨ Created with our AI Image Creator. #AIGenerated #CreativeAI #DigitalArt');
    formData.append('access_token', pageToken);
    
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString()
    });

    const data = await response.json();
    console.log('Facebook upload response:', data);
    
    if (!data.id) {
      const errorMsg = data.error?.message || 'Failed to upload to Facebook';
      console.error('Facebook upload failed:', errorMsg);
      throw new Error(errorMsg);
    }

    console.log('Facebook upload completed successfully with post ID:', data.id);
    return { success: true };
    
  } catch (error) {
    console.error('Facebook upload error:', error.message);
    return { success: false, error: error.message };
  }
}

// Helper endpoint to get Facebook Page ID
app.get('/api/facebook-pages', async (req, res) => {
  try {
    const pageToken = process.env.FACEBOOK_PAGE_TOKEN;
    
    if (!pageToken) {
      return res.status(400).json({
        error: 'Facebook page token not configured'
      });
    }

    console.log('Fetching Facebook pages...');
    
    // Get user's pages
    const response = await fetch(`https://graph.facebook.com/v18.0/me/accounts?access_token=${pageToken}`);
    const data = await response.json();
    
    if (data.error) {
      console.error('Facebook Graph API error:', data.error);
      return res.status(400).json({
        error: data.error.message
      });
    }

    console.log('Available Facebook Pages:');
    data.data.forEach(page => {
      console.log(`- Name: "${page.name}" | ID: ${page.id}`);
    });
    
    res.json({
      success: true,
      pages: data.data.map(page => ({
        name: page.name,
        id: page.id,
        access_token: page.access_token
      }))
    });

  } catch (error) {
    console.error('Error fetching Facebook pages:', error.message);
    res.status(500).json({
      error: 'Failed to fetch Facebook pages'
    });
  }
});

// Token validation endpoint for debugging
app.get('/api/validate-tokens', async (req, res) => {
  try {
    const results = {};
    
    // Test Instagram token
    if (process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_BUSINESS_ID) {
      try {
        const instagramTestUrl = `https://graph.facebook.com/v18.0/${process.env.INSTAGRAM_BUSINESS_ID}?fields=id,username&access_token=${process.env.INSTAGRAM_ACCESS_TOKEN}`;
        const instagramResponse = await fetch(instagramTestUrl);
        const instagramData = await instagramResponse.json();
        
        results.instagram = {
          valid: !instagramData.error,
          data: instagramData,
          status: instagramResponse.status
        };
      } catch (error) {
        results.instagram = {
          valid: false,
          error: error.message
        };
      }
    } else {
      results.instagram = {
        valid: false,
        error: 'Missing Instagram credentials'
      };
    }
    
    // Test Facebook token
    if (process.env.FACEBOOK_PAGE_TOKEN && process.env.FACEBOOK_PAGE_ID) {
      try {
        const facebookTestUrl = `https://graph.facebook.com/v18.0/${process.env.FACEBOOK_PAGE_ID}?fields=id,name&access_token=${process.env.FACEBOOK_PAGE_TOKEN}`;
        const facebookResponse = await fetch(facebookTestUrl);
        const facebookData = await facebookResponse.json();
        
        results.facebook = {
          valid: !facebookData.error,
          data: facebookData,
          status: facebookResponse.status
        };
      } catch (error) {
        results.facebook = {
          valid: false,
          error: error.message
        };
      }
    } else {
      results.facebook = {
        valid: false,
        error: 'Missing Facebook credentials'
      };
    }
    
    res.json({
      success: true,
      tokens: results
    });
    
  } catch (error) {
    console.error('Token validation error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to validate tokens'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});