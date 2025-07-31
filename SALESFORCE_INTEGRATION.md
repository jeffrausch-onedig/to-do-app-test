# Salesforce Community Integration Guide

This guide walks you through integrating the message-based Todo App into your Salesforce Community using Lightning Web Components (LWC).

## Architecture Overview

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
```

## Phase 1: Deploy Your Todo App

### Step 1: Host Your App
Deploy your Todo App to a domain that supports HTTPS. Recommended platforms:

**Vercel (Recommended)**
1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically

**Netlify**
1. Connect repository or drag-and-drop deployment
2. Configure environment variables
3. Enable automatic deployments

**Custom Domain Requirements:**
- Must support HTTPS (required for Salesforce iframe)
- Must be accessible from Salesforce domains
- Should support CORS headers

### Step 2: Configure CSP Headers
Ensure your hosting platform returns proper CSP headers:

```
Content-Security-Policy: frame-ancestors 'self' https://*.force.com https://*.salesforce.com https://*.my.site.com
X-Frame-Options: SAMEORIGIN
```

## Phase 2: Salesforce Setup

### Step 3: Add Trusted Site in Salesforce
1. Go to **Setup** → **CSP Trusted Sites**
2. Click **New Trusted Site**
3. Add your app domain with these contexts:
   - `connect-src` (for API calls)
   - `frame-src` (for iframe embedding)
   - `script-src` (if needed for additional scripts)

Example:
- **Trusted Site URL**: `https://your-todo-app.vercel.app`
- **Context**: `connect-src frame-src`

### Step 4: Create Lightning Web Component

Create a new LWC called `todoAppContainer`:

**todoAppContainer.js**
```javascript
import { LightningElement, track, wire } from 'lwc';
import { getRecord } from 'lightning/uiRecordApi';
import Id from '@salesforce/user/Id';
import USER_NAME_FIELD from '@salesforce/schema/User.Name';

export default class TodoAppContainer extends LightningElement {
    @track appHeight = '600px';
    userId = Id;
    
    // Your app URL - update this with your deployed app URL
    appUrl = 'https://your-todo-app.vercel.app';
    
    // Wire to get current user information
    @wire(getRecord, { recordId: '$userId', fields: [USER_NAME_FIELD] })
    user;

    connectedCallback() {
        // Listen for messages from the iframe
        window.addEventListener('message', this.handleMessage.bind(this));
    }

    disconnectedCallback() {
        window.removeEventListener('message', this.handleMessage.bind(this));
    }

    handleMessage(event) {
        // Validate origin for security
        if (!this.isValidOrigin(event.origin)) {
            console.warn('Message from untrusted origin:', event.origin);
            return;
        }

        const { action, height, state, error } = event.data;

        switch (action) {
            case 'app_ready':
                this.sendContextToApp();
                break;
            case 'resize':
                this.updateAppHeight(height);
                break;
            case 'state_update':
                this.handleStateUpdate(state);
                break;
            case 'error':
                this.handleAppError(error);
                break;
            case 'analytics':
                this.handleAnalytics(event.data);
                break;
        }
    }

    isValidOrigin(origin) {
        // Add your app domain here
        const trustedDomains = [
            'https://your-todo-app.vercel.app',
            'https://your-todo-app.netlify.app'
        ];
        return trustedDomains.includes(origin);
    }

    sendContextToApp() {
        const iframe = this.template.querySelector('iframe');
        if (iframe && iframe.contentWindow) {
            const context = {
                action: 'set_context',
                data: {
                    companyId: this.getCompanyId(),
                    userId: this.userId,
                    userRole: this.getUserRole(),
                    sessionToken: this.getSessionToken()
                }
            };
            
            iframe.contentWindow.postMessage(context, this.appUrl);
        }
    }

    updateAppHeight(height) {
        this.appHeight = Math.max(height, 400) + 'px';
    }

    handleStateUpdate(state) {
        console.log('Todo app state updated:', state);
        // You can dispatch custom events here to notify parent components
        this.dispatchEvent(new CustomEvent('appstatechange', {
            detail: state
        }));
    }

    handleAppError(error) {
        console.error('Error from Todo App:', error);
        // Handle errors - could show toast notifications
    }

    handleAnalytics(analyticsData) {
        console.log('Analytics from Todo App:', analyticsData);
        // Send to your analytics platform
    }

    // Helper methods to get Salesforce context
    getCompanyId() {
        // Return your organization/company identifier
        // This could be from custom settings, org info, or account context
        return 'your_company_id';
    }

    getUserRole() {
        // Return user role information
        return 'standard_user';
    }

    getSessionToken() {
        // If needed for authentication
        return null;
    }

    handleRefreshData() {
        const iframe = this.template.querySelector('iframe');
        if (iframe && iframe.contentWindow) {
            iframe.contentWindow.postMessage({
                action: 'refresh_data'
            }, this.appUrl);
        }
    }
}
```

**todoAppContainer.html**
```html
<template>
    <lightning-card title="Todo Management" icon-name="utility:checklist">
        <div slot="actions">
            <lightning-button 
                label="Refresh" 
                onclick={handleRefreshData}
                variant="neutral">
            </lightning-button>
        </div>
        
        <div class="slds-card__body slds-card__body_inner">
            <div class="iframe-container">
                <iframe
                    src={appUrl}
                    style={iframeStyle}
                    title="Todo App"
                    frameborder="0"
                    scrolling="no">
                </iframe>
            </div>
        </div>
    </lightning-card>
</template>
```

**todoAppContainer.css**
```css
.iframe-container {
    width: 100%;
    min-height: 400px;
}

iframe {
    width: 100%;
    border: none;
    overflow: hidden;
}
```

**todoAppContainer.js-meta.xml**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<LightningComponentBundle xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>58.0</apiVersion>
    <isExposed>true</isExposed>
    <targets>
        <target>lightning__RecordPage</target>
        <target>lightning__AppPage</target>
        <target>lightning__HomePage</target>
        <target>lightningCommunity__Page</target>
    </targets>
</LightningComponentBundle>
```

## Phase 3: Advanced Configuration

### Step 5: Enhanced Security
For production deployments, implement additional security:

**Row Level Security (RLS) in Supabase:**
```sql
-- Update RLS policies for company-based access
DROP POLICY IF EXISTS "Allow all operations on todos" ON public.todos;

-- Create company-specific policy
CREATE POLICY "Company access only" ON public.todos
    FOR ALL 
    TO anon, authenticated
    USING (company_id = current_setting('app.current_company_id', true))
    WITH CHECK (company_id = current_setting('app.current_company_id', true));
```

**Authentication Flow:**
1. Salesforce LWC gets user session
2. Passes secure token to Todo App
3. Todo App validates token with Salesforce or uses JWT
4. Set company context in Supabase session

### Step 6: Theme Integration
Make your app match Salesforce themes:

**In your LWC:**
```javascript
sendThemeToApp() {
    const iframe = this.template.querySelector('iframe');
    if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
            action: 'theme_change',
            data: {
                primaryColor: '#0176d3',
                backgroundColor: '#fafaf9',
                textColor: '#080707'
            }
        }, this.appUrl);
    }
}
```

### Step 7: Error Handling and Monitoring
Implement comprehensive error handling:

**In your LWC:**
```javascript
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

handleAppError(error) {
    const evt = new ShowToastEvent({
        title: 'Todo App Error',
        message: error.message,
        variant: 'error'
    });
    this.dispatchEvent(evt);
}
```

## Phase 4: Deployment and Testing

### Step 8: Community Builder Integration
1. Go to **Setup** → **All Communities**
2. Click **Builder** for your community
3. Add your LWC to the desired page
4. Configure component properties
5. Publish the community

### Step 9: Testing Checklist
- [ ] App loads correctly in iframe
- [ ] Context is passed from Salesforce to app
- [ ] Data is filtered by company/user context
- [ ] Auto-resize works properly
- [ ] Error handling functions correctly
- [ ] Analytics events are captured
- [ ] Offline fallback works
- [ ] Cross-origin security is enforced

### Step 10: Production Considerations
**Performance:**
- Enable CDN for your app
- Optimize JavaScript bundle size
- Implement proper caching headers

**Security:**
- Use HTTPS everywhere
- Validate all message origins
- Implement proper authentication
- Set up monitoring and alerting

**Scalability:**
- Configure database connection pooling
- Set up proper indexes in Supabase
- Monitor API rate limits
- Implement error retry logic

## Troubleshooting

**Common Issues:**
1. **Iframe not loading**: Check CSP Trusted Sites configuration
2. **Messages not received**: Verify origin validation in both LWC and app
3. **Context not applied**: Check message format and timing
4. **Auto-resize not working**: Ensure MutationObserver is functioning
5. **Database access denied**: Verify RLS policies and context setting

**Debug Mode:**
Enable debug mode in your app by adding `?debug=true` to the iframe URL for detailed console logging.

## Next Steps
- Implement real-time updates using Supabase subscriptions
- Add file attachment capabilities
- Create dashboard views for managers
- Implement task assignment workflows
- Add email notifications