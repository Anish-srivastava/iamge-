// Facebook Page ID Finder Utility
// This script helps you find your Facebook Page ID using your page access token

require('dotenv').config();

async function findFacebookPageId() {
  const pageToken = process.env.FACEBOOK_PAGE_TOKEN;
  
  if (!pageToken) {
    console.error('❌ FACEBOOK_PAGE_TOKEN not found in .env file');
    console.log('\n💡 Please make sure you have added your Facebook page token to the .env file:');
    console.log('FACEBOOK_PAGE_TOKEN=your_facebook_page_token_here');
    return;
  }

  try {
    console.log('🔍 Searching for your Facebook pages...\n');
    
    const response = await fetch(`https://graph.facebook.com/v18.0/me/accounts?access_token=${pageToken}`);
    const data = await response.json();
    
    if (data.error) {
      console.error('❌ Facebook Graph API Error:');
      console.error(`   ${data.error.message}`);
      console.log('\n💡 Make sure your Facebook page token is valid and has the correct permissions.');
      return;
    }

    if (!data.data || data.data.length === 0) {
      console.log('❌ No Facebook pages found.');
      console.log('\n💡 Make sure:');
      console.log('   1. You are an admin of at least one Facebook page');
      console.log('   2. Your access token has the "pages_manage_posts" permission');
      return;
    }

    console.log('✅ Found Facebook pages:\n');
    
    data.data.forEach((page, index) => {
      console.log(`📄 Page ${index + 1}:`);
      console.log(`   Name: "${page.name}"`);
      console.log(`   ID: ${page.id}`);
      console.log(`   Category: ${page.category || 'Not specified'}`);
      console.log('');
    });

    if (data.data.length === 1) {
      const page = data.data[0];
      console.log('📝 To configure this page in your .env file, add:');
      console.log(`FACEBOOK_PAGE_ID=${page.id}`);
      console.log('');
      console.log('🎉 Copy the line above and paste it into your .env file!');
    } else {
      console.log('📝 To configure one of these pages, choose the ID you want and add to your .env file:');
      console.log('FACEBOOK_PAGE_ID=<chosen_page_id>');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('\n💡 Make sure you have an internet connection and your token is valid.');
  }
}

// Run the script
console.log('🚀 Facebook Page ID Finder');
console.log('=' .repeat(40));
findFacebookPageId();