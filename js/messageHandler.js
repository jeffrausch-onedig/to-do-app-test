// Message-based communication system for Salesforce iframe integration
class MessageHandler {
    constructor() {
        this.trustedOrigins = [
            'https://your-community.force.com',
            'https://onedigital--c.sandbox.my.site.com',
            'https://onedigital.my.site.com'
        ];
        this.context = {
            companyId: null,
            userId: null,
            userRole: null,
            sessionToken: null,
            isEmbedded: false
        };
        this.listeners = new Map();
        this.init();
    }

    init() {
        // Listen for messages from parent (Salesforce)
        window.addEventListener('message', (event) => this.handleMessage(event));
        
        // Detect if running in iframe
        this.context.isEmbedded = window.self !== window.top;
        
        // Send ready signal to parent
        if (this.context.isEmbedded) {
            this.sendToParent({
                action: 'app_ready',
                timestamp: Date.now()
            });
        }

        // Auto-resize support
        this.setupAutoResize();
    }

    handleMessage(event) {
        // Validate origin for security
        if (!this.isValidOrigin(event.origin)) {
            console.warn('Message from untrusted origin:', event.origin);
            return;
        }

        const { action, data } = event.data;

        switch (action) {
            case 'set_context':
                this.setContext(data);
                break;
            case 'refresh_data':
                this.emit('refresh_requested', data);
                break;
            case 'theme_change':
                this.emit('theme_changed', data);
                break;
            case 'user_permissions':
                this.emit('permissions_updated', data);
                break;
            default:
                console.log('Unknown message action:', action, data);
        }
    }

    setContext(contextData) {
        const oldContext = { ...this.context };
        
        this.context = {
            ...this.context,
            ...contextData
        };

        console.log('Context updated:', this.context);
        
        // Emit context change event
        this.emit('context_changed', {
            oldContext,
            newContext: this.context
        });
    }

    getContext() {
        return { ...this.context };
    }

    isValidOrigin(origin) {
        // Allow localhost for development
        if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
            return true;
        }
        
        return this.trustedOrigins.some(trustedOrigin => 
            origin === trustedOrigin || origin.endsWith(trustedOrigin.substring(8))
        );
    }

    sendToParent(message) {
        if (!this.context.isEmbedded) return;

        // Send to all trusted origins to handle different environments
        this.trustedOrigins.forEach(origin => {
            try {
                window.parent.postMessage(message, origin);
            } catch (error) {
                console.warn('Failed to send message to:', origin, error);
            }
        });
    }

    // Event system for internal communication
    on(eventName, callback) {
        if (!this.listeners.has(eventName)) {
            this.listeners.set(eventName, []);
        }
        this.listeners.get(eventName).push(callback);
    }

    off(eventName, callback) {
        if (this.listeners.has(eventName)) {
            const callbacks = this.listeners.get(eventName);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    emit(eventName, data) {
        if (this.listeners.has(eventName)) {
            this.listeners.get(eventName).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error('Error in event listener:', error);
                }
            });
        }
    }

    // Auto-resize functionality for iframe
    setupAutoResize() {
        if (!this.context.isEmbedded) return;

        const sendHeightUpdate = () => {
            const height = Math.max(
                document.body.scrollHeight,
                document.body.offsetHeight,
                document.documentElement.clientHeight,
                document.documentElement.scrollHeight,
                document.documentElement.offsetHeight
            );

            this.sendToParent({
                action: 'resize',
                height: height + 20 // Add some padding
            });
        };

        // Send initial height
        setTimeout(sendHeightUpdate, 100);

        // Monitor for DOM changes
        const observer = new MutationObserver(() => {
            clearTimeout(this.resizeTimeout);
            this.resizeTimeout = setTimeout(sendHeightUpdate, 100);
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true
        });

        // Monitor for window resize
        window.addEventListener('resize', sendHeightUpdate);
    }

    // Send app state updates to parent
    sendStateUpdate(state) {
        this.sendToParent({
            action: 'state_update',
            state: state,
            timestamp: Date.now()
        });
    }

    // Send error notifications to parent
    sendError(error) {
        this.sendToParent({
            action: 'error',
            error: {
                message: error.message,
                stack: error.stack,
                timestamp: Date.now()
            }
        });
    }

    // Send analytics/tracking events to parent
    sendAnalytics(eventName, properties = {}) {
        this.sendToParent({
            action: 'analytics',
            event: eventName,
            properties: {
                ...properties,
                timestamp: Date.now(),
                userId: this.context.userId,
                companyId: this.context.companyId
            }
        });
    }
}

// Export for use in other modules
window.MessageHandler = MessageHandler;