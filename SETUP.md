# Todo App Cloud Setup Guide

This guide will help you set up external database storage and cloud persistence for the Todo App using Supabase.

## Prerequisites

- A modern web browser
- Internet connection
- Basic understanding of environment variables

## Step 1: Create a Supabase Account

1. Go to [supabase.com](https://supabase.com)
2. Sign up for a free account
3. Create a new project
4. Choose a project name and password
5. Select your preferred region

## Step 2: Set Up the Database

1. In your Supabase dashboard, go to the **SQL Editor**
2. Copy the contents of `schema.sql` from this project
3. Paste it into the SQL Editor and click **Run**
4. This will create the `todos` table with proper indexing and Row Level Security

## Step 3: Configure Your App

1. In your Supabase dashboard, go to **Settings** > **API**
2. Copy your **Project URL** and **anon public key**
3. Open `js/config.js` in your project
4. Replace the placeholder values:

```javascript
const SUPABASE_CONFIG = {
    url: 'YOUR_PROJECT_URL_HERE',
    anonKey: 'YOUR_ANON_KEY_HERE'
};
```

## Step 4: Test the Connection

1. Open `index.html` in your web browser
2. Check the connection status indicator at the top
3. If connected successfully, you'll see "Connected to cloud database" with a green indicator
4. If it shows "Using local storage" with a red indicator, check your configuration

## Features Enabled

### ✅ **Cloud Database Storage**
- All todos are stored in PostgreSQL on Supabase
- Real-time sync across devices
- Automatic backup and recovery

### ✅ **Fallback to Local Storage**
- If cloud connection fails, app continues to work offline
- Data is stored locally using browser localStorage
- Optional sync to cloud when connection is restored

### ✅ **Data Migration**
- Existing local todos can be synced to the cloud
- Prompted automatically on first cloud connection
- One-time migration process

### ✅ **Error Handling**
- Graceful degradation when offline
- User-friendly error messages
- Loading states for all operations

## Environment Variables (Optional)

For production deployment, create a `.env` file:

```bash
SUPABASE_URL=your_supabase_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here
NODE_ENV=production
```

## Security Notes

- The current setup uses public access for simplicity
- For production apps, implement user authentication
- Modify Row Level Security policies for user-specific access
- Never commit your actual keys to version control

## Deployment Options

### **Vercel (Recommended)**
1. Push your code to GitHub
2. Connect your GitHub repo to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically

### **Netlify**
1. Drag and drop your project folder to Netlify
2. Set environment variables in Netlify dashboard
3. Enable automatic deployments from Git

### **GitHub Pages**
1. Update config.js with your actual Supabase credentials
2. Push to a GitHub repository
3. Enable GitHub Pages in repository settings

## Advanced Features (Future Enhancements)

- **User Authentication**: Add Supabase Auth for user-specific todos
- **Real-time Updates**: Use Supabase realtime subscriptions
- **File Attachments**: Add file upload with Supabase Storage
- **Team Collaboration**: Share todos between users
- **Offline Sync**: Advanced offline-first capabilities

## Troubleshooting

### Connection Issues
- Verify your Supabase URL and API key
- Check browser console for error messages
- Ensure your Supabase project is active

### CORS Issues
- Supabase handles CORS automatically
- If issues persist, check your project's API settings

### Database Errors
- Verify the schema was created correctly
- Check Row Level Security policies
- Review Supabase logs in the dashboard

## Support

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Community](https://github.com/supabase/supabase/discussions)
- Project issues: Check the browser console for detailed error messages