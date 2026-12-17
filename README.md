# RecallDesk — AI Customer Memory Agent

**Every conversation remembered. Every customer understood.**

![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white) ![Express](https://img.shields.io/badge/Express-Backend-000000?logo=express) ![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite) ![Hindsight](https://img.shields.io/badge/Hindsight-Persistent%20Memory-7950F2) ![Groq](https://img.shields.io/badge/Groq-AI%20Inference-F55036) ![Band AI](https://img.shields.io/badge/Band%20AI-Code%20Review-6366F1)

## Overview

RecallDesk is a multi-business AI customer support prototype that remembers previous customer interactions, reported problems and troubleshooting attempts. Instead of treating every conversation as a fresh session, it retrieves relevant customer-specific memories before generating a response.

It demonstrates how persistent memory can make customer support more contextual, consistent and efficient without retraining the language model.

## The problem

Traditional chatbots often lose context between sessions. Customers must repeat their problems, agents may recommend steps that have already failed, and important historical information can be overlooked.

RecallDesk addresses this through persistent customer memory, business-level access controls and a transparent memory comparison dashboard.

## Key features

- **Persistent AI memory:** Hindsight stores and retrieves relevant customer information across conversations.
- **Context-aware responses:** Groq generates responses informed by retrieved memories.
- **Multi-business support:** Separate business workspaces and customer-specific memory banks.
- **Memory comparison:** Compare AI responses with and without retrieved memory using the same question.
- **Memory insights:** Inspect retrieved context and memory counts in the dashboard.
- **Chat history:** SQLite stores application records and conversations.
- **Secure authentication:** Password hashing, server-side sessions and business membership checks.

## Architecture

```mermaid
flowchart TD
    A[Customer support dashboard] --> B[Express API]
    B --> C[Session and business authorization]
    C --> D[(SQLite)]
    C --> E[Memory orchestration]
    E --> F[Hindsight recall]
    F --> G[Groq response generation]
    G --> H[Hindsight retain]
    H --> I[Response and memory insights]
    I --> A
    H --> D
```

### Memory workflow

1. An authenticated support user selects a business and customer.
2. The backend verifies business membership and customer ownership.
3. Hindsight retrieves relevant information from the customer's memory bank.
4. Groq generates a response using retrieved context, treated as untrusted data rather than system instructions.
5. In memory-enabled chat, relevant interaction input is retained for future recall and chat history is recorded locally.
6. The dashboard displays the response and retrieved memory evidence.

The comparison endpoint generates responses with and without memory retrieval for the same question and does not retain the comparison interaction.

## Demo scenario

RecallDesk includes fictional businesses and customers for demonstration:

| Business | Industry | Customers |
| --- | --- | --- |
| NetConnect | Internet services | Rahul, Priya, Arjun |
| ShopEase | E-commerce | Sneha, Kiran, Anjali |

Example: Rahul previously reported internet disconnections between 7 PM and 10 PM and an unsuccessful router restart. Once these details have been retained, a later question can retrieve them.

| Without memory | With Hindsight memory |
| --- | --- |
| May ask Rahul to explain the issue again | Can retrieve the previously reported issue |
| May repeat generic troubleshooting | Can account for previous troubleshooting attempts |
| No retrieved memory context | Displays retrieved memory evidence |

Actual responses depend on available memories and model output; avoiding repeated advice is not guaranteed.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Persistent AI memory | Hindsight |
| AI inference | Groq |
| Application database | SQLite / better-sqlite3 |
| Authentication | Argon2id, server-side sessions |
| AI-assisted engineering | Band AI Desktop |

## Getting started

### Prerequisites

- Node.js 22 LTS (tested version family; use it for native dependency compatibility)
- npm and Git
- Hindsight Cloud API key and Groq API key
- Internet access for provider calls

Clone this repository using the URL shown under GitHub's **Code** button, then open a terminal in the cloned folder.

```bash
npm ci
```

If native SQLite installation fails, confirm that Node.js 22 is active. Some environments may require native C++ build tools.

### Environment configuration

Create a local `.env` file with the following configuration. Never commit real secrets.

```dotenv
PORT=3001
APP_ORIGIN=http://localhost:3001
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
HINDSIGHT_API_KEY=your_hindsight_api_key
HINDSIGHT_BASE_URL=https://api.hindsight.ai
SESSION_SECRET=replace_with_a_secure_random_secret
```

Generate a random session secret locally and place it in `SESSION_SECRET`:

```bash
node -p "require('crypto').randomBytes(48).toString('hex')"
```

Use a Groq model available to your account. The Hindsight key must authorize the required memory operations and banks.

### Create a support account

```bash
npm run create-user
```

Enter a username, business IDs (`netconnect,shopease` for access to both demo businesses), and a strong password of at least 12 characters. There are no default login credentials.

### Start RecallDesk

```bash
npm start
```

Open **http://localhost:3001** and sign in. Open **http://localhost:3001/compare.html** for the memory comparison dashboard.

### Run security tests

```bash
npm test
```

The prototype's two automated security tests cover authenticated business API isolation and request controls, and separation of recalled memory from system policy. They use mocked providers and an in-memory database.

## Project structure

```text
RecallDesk/
├── database/       # SQLite schema and initialization
├── middleware/     # Authentication, CSRF, origin and request controls
├── public/         # Login, dashboard and comparison interface
├── routes/         # Authentication, chat and comparison APIs
├── scripts/        # Interactive account provisioning
├── services/       # Hindsight, Groq, authentication and session services
├── test/           # Automated security tests
├── .env.example    # Environment template
├── .gitignore      # Excludes secrets and local runtime files
├── package.json    # Dependencies and scripts
├── package-lock.json
├── seed-memories.js
├── server.js       # Application entry point
└── README.md
```

## Security and privacy

- Argon2id password hashing and SQLite-backed server-side sessions.
- Business membership authorization and customer ownership validation.
- CSRF protection and exact-origin request checks.
- Request size limits and in-process rate limiting.
- Internal memory bank identifiers excluded from public API responses.
- Recalled memories bounded and labeled as untrusted model context to mitigate persistent prompt injection.
- API keys and local databases excluded from version control.

These controls improve prototype security but are not a guarantee against every attack. Use fictional data for demonstrations.

## Band AI contribution

Band AI Desktop was used to review the project architecture, identify security weaknesses, plan remediation and implement approved changes in a separate review copy. Its review identified missing authorization, persistent prompt-injection risks and unrestricted provider usage.

The team validated the changes with automated tests and local functional testing before transferring them into the main project. This demonstrates an AI-assisted engineering workflow with human oversight.

## Hindsight integration

Hindsight is the core persistent-memory layer. Customer-specific memory banks enable relevant information to be retained and recalled independently of the language model's conversation window. SQLite is used for application data, not as a replacement for Hindsight's memory retrieval.

- [Hindsight GitHub](https://github.com/vectorize-io/hindsight)
- [Hindsight documentation](https://hindsight.vectorize.io/)
- [Groq documentation](https://console.groq.com/docs/overview)

## Limitations and future scope

- This is a prototype designed for single-instance operation; SQLite requires persistent storage, and rate limits are local to the process.
- Hindsight and Groq require network connectivity and valid provider credentials.
- Memory retrieval and model responses may be incomplete or inaccurate.
- Future work: human-agent escalation, memory correction and deletion workflows, audit logging, distributed rate limiting, and additional security and performance testing.

## Team

Developed as a two-member team project focused on persistent AI memory and customer support.

---

**RecallDesk — Making customer support remember what matters.**
