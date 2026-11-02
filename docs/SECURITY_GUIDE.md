# Security & Compliance Guide

## 1. Authentication & Token Management
- **Stateless JWT Verification:** JWT tokens are signed using a minimum 256-bit (32 character) secret key. Tokens expire in 7 days by default.
- **Biometric WebAuthn Support:** Supports FIDO2 / WebAuthn public-key authentication, preventing password compromise.
- **Gateway Verification:** The API Gateway validates tokens at the edge, rejecting unauthorized requests before they consume microservice CPU or bandwidth.

## 2. Injection and Input Sanitization
- **MongoDB NoSQL Injection Prevention:** Query parameters are validated and cast into strict primitive types. Regex inputs use `escapeRegex` utility to prevent ReDoS attacks.
- **Cross-Site Scripting (XSS):** Security headers configured via `helmet` and custom middlewares enforce Content Security Policies (CSP), frame denial, and MIME sniffing protection.
- **CORS Restrictions:** Only approved origins (such as `localhost:3000`, `localhost:5173`, and production domains) are granted Access-Control-Allow-Origin headers.

## 3. Data Protection in Transit & at Rest
- **In-Transit:** All production traffic through the AWS Application Load Balancer requires TLS 1.3 / 1.2 with automatic HTTP-to-HTTPS redirection.
- **Internal Network Isolation:** Kubernetes Network Policies prevent public traffic from reaching downstream microservices directly; only the API Gateway and internal service cluster IPs can route traffic.
- **At-Rest:** MongoDB Atlas volumes and AWS EBS node volumes use AES-256 encryption.

