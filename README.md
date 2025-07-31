# Todo App POC - Message-Based Salesforce Integration

A proof-of-concept todo list application designed for iframe embedding in Salesforce Communities with message-based communication, external database storage, and cloud persistence.

## 🚀 Key Features

- ✅ **Full CRUD Operations**: Create, Read, Update, Delete todos
- ☁️ **Cloud Database Storage**: PostgreSQL database via Supabase with multi-tenancy
- 💾 **Smart Fallback**: Automatic fallback to local storage when offline
- 🔄 **Data Migration**: Sync existing local data to cloud
- 🎯 **Filtering**: View All, Active, or Completed todos
- 🎨 **Salesforce Lightning Design System**: Compatible with Salesforce styling
- 📱 **Responsive Design**: Mobile-friendly interface
- ⚡ **Vanilla JavaScript**: No framework dependencies for easy integration
- 🔗 **Real-time Ready**: Architecture prepared for real-time updates
- 📡 **Message-Based Communication**: PostMessage API for secure iframe integration
- 🏢 **Multi-Tenant**: Company and user context isolation
- 🔒 **Security**: CSP headers and origin validation for iframe safety
- 📊 **Analytics**: Built-in event tracking and state reporting
- 🎨 **Theme Integration**: Dynamic theming support for Salesforce branding

## Quick Start

### Option 1: Local Development (Offline Mode)
1. Navigate to the `todo-app-poc` directory
2. Open `index.html` in a web browser
3. App will run in offline mode with local storage

### Option 2: Cloud-Enabled Setup
1. Follow the detailed setup guide in [`SETUP.md`](SETUP.md)
2. Configure your Supabase database credentials
3. Enjoy cloud synchronization across devices!

### Option 3: Salesforce Integration Testing
1. Open [`test-iframe.html`](test-iframe.html) to simulate iframe embedding
2. Test message-based communication and context passing
3. Follow [`SALESFORCE_INTEGRATION.md`](SALESFORCE_INTEGRATION.md) for full integration

## 🏗️ Architecture

### Message-Based Integration Architecture
```
┌─────────────────────────────┐    ┌─────────────────────────────┐
│    Salesforce Community     │    │     External Todo App       │
│                             │    │                             │
│  ┌─────────────────────────┐ │    │ ┌─────────────────────────┐ │
│  │   Lightning Web         │ │    │ │   Message Handler       │ │
│  │   Component (LWC)       │◄┼────┼►│   - Context Management  │ │
│  │                         │ │    │ │   - Event Communication │ │
│  │ - User Context          │ │    │ │   - Auto Resize         │ │
│  │ - Company Context       │ │    │ └─────────────────────────┘ │
│  │ - Iframe Container      │ │    │                             │
│  │ - Message Handling      │ │    │ ┌─────────────────────────┐ │
│  └─────────────────────────┘ │    │ │   Todo App              │ │
│                             │    │ │   - Multi-tenant Data   │ │
│                             │    │ │   - Cloud Persistence   │ │
│                             │    │ │   - Offline Fallback    │ │
└─────────────────────────────┘    │ └─────────────────────────┘ │
                                   └─────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    Database Layer                                │
│  ┌─────────────────┐    ┌──────────────────┐    ┌─────────────┐ │
│  │   Frontend      │    │   Database       │    │   Storage   │ │
│  │   (Vanilla JS)  │◄──►│   (Supabase)     │◄──►│   (Future)  │ │
│  │                 │    │   PostgreSQL     │    │             │ │
│  │ - Message API   │    │   - Multi-tenant │    │ - Files     │ │
│  │ - Local Cache   │    │   - RLS          │    │ - Assets    │ │
│  │ - Offline       │    │   - Real-time    │    │ - Backups   │ │
│  └─────────────────┘    └──────────────────┘    └─────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Salesforce Integration Ready

This app is built with Salesforce Community integration in mind:

- Uses Salesforce Lightning Design System (SLDS) classes
- CSS scoped with `.slds-scope` for namespace safety
- Vanilla JavaScript for compatibility with Salesforce environments
- No external dependencies beyond SLDS CDN
- Component-based structure suitable for Lightning Web Components conversion

## File Structure

```
todo-app-poc/
├── index.html                    # Main HTML structure with cloud integration
├── test-iframe.html             # Iframe embedding test page
├── css/
│   └── styles.css               # SLDS-compatible styling + cloud UI states
├── js/
│   ├── config.js                # Supabase configuration
│   ├── messageHandler.js        # PostMessage API communication
│   ├── database.js              # Database service with multi-tenant support
│   └── app.js                  # Core application logic (message-enabled)
├── schema.sql                   # Multi-tenant database schema for Supabase
├── SETUP.md                    # Detailed cloud setup instructions
├── SALESFORCE_INTEGRATION.md   # Complete Salesforce integration guide
├── vercel.json                 # Vercel deployment configuration with CSP
├── _headers                    # Netlify headers configuration
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore patterns
└── assets/                    # Future assets (images, icons)
```

## Core Functionality

### CRUD Operations
- **Create**: Add new todos with the input field
- **Read**: View todos with filtering options
- **Update**: Double-click to edit todo text, click checkbox to toggle completion
- **Delete**: Remove individual todos or clear all completed

### Data Persistence
- **Cloud-first**: PostgreSQL database via Supabase
- **Smart fallback**: Automatic fallback to `localStorage` when offline
- **Data structure**: `{ id, text, completed, createdAt }`
- **Migration support**: Sync existing local data to cloud
- **Real-time ready**: Architecture prepared for live updates

### Filtering
- **All**: Show all todos
- **Active**: Show only incomplete todos  
- **Completed**: Show only completed todos

## Integration Notes for Salesforce

When integrating into Salesforce Community:

1. Convert to Lightning Web Component structure
2. Replace Supabase calls with Apex/Database operations
3. Leverage existing cloud architecture patterns
4. Implement user-specific todo lists with proper sharing rules
5. Use Lightning Data Service for real-time updates
6. Maintain the fallback logic for offline scenarios

## Browser Compatibility

- Modern browsers supporting ES6+ features
- LocalStorage support required
- Flexbox and CSS Grid support recommended