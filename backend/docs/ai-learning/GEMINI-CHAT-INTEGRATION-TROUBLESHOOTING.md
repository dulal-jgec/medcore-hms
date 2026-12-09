# Gemini Chat Integration — Troubleshooting Notes

## Overview

Integrated Google Gemini with the existing MedCore Spring Boot backend using Spring AI. The goal was to expose a secured REST endpoint that accepts a question and returns an AI-generated response.

## Environment

- Java 21
- Spring Boot 3.5.5
- Spring AI 1.1.8
- Google GenAI Spring AI starter
- Gemini API key from Google AI Studio
- PostgreSQL and the existing MedCore backend configuration

> **Security note:** Keep `GEMINI_API_KEY` in the local `.env` file or a secure environment-variable store. Never commit the actual API key. Use synthetic, non-sensitive data while experimenting with the Gemini free tier; do not send real patient information.

## Implementation

### 1. Configure the Gemini provider

The OpenAI starter was removed and the Google GenAI starter was used instead.

Relevant Maven dependency:

```xml
<dependency>
    <groupId>org.springframework.ai</groupId>
    <artifactId>spring-ai-starter-model-google-genai</artifactId>
</dependency>
```

The Gemini API key is read from an environment variable:

```yaml
spring:
  ai:
    google:
      genai:
        api-key: ${GEMINI_API_KEY}
        chat:
          options:
            model: gemini-3.5-flash-lite
            temperature: 0.2
```

Local `.env` entry:

```env
GEMINI_API_KEY=your_actual_api_key
```

Do not commit the real `.env` file.

### 2. Create the ChatClient bean

`AiConfig.java`:

```java
@Configuration
public class AiConfig {

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder) {
        return builder.build();
    }
}
```

### 3. Add the AI service

`AiService.java`:

```java
@Service
public class AiService {

    private final ChatClient chatClient;

    public AiService(ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    public String generateResponse(String question) {
        return chatClient.prompt()
                .user(question)
                .call()
                .content();
    }
}
```

### 4. Validate the request

`AiRequest.java`:

```java
public record AiRequest(
        @NotBlank(message = "Question cannot be empty")
        @Size(max = 2000, message = "Question must not exceed 2000 characters")
        String question
) {}
```

### 5. Expose the REST endpoint

`AiController.java`:

```java
@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/chat")
    public String chat(@Valid @RequestBody AiRequest request) {
        return aiService.generateResponse(request.question());
    }
}
```

The endpoint was tested through Swagger using the existing Bearer-token authentication.

## Problems Encountered and Solutions

### Problem: Two ChatModel beans were detected

**Observed error**

Spring AI's `ChatClientAutoConfiguration` found two candidate beans:

- `googleGenAiChatModel`
- `openAiChatModel`

**Root cause**

The OpenAI starter was still present on the classpath along with the Google GenAI starter. Both providers contributed a ChatModel bean, so Spring could not choose one automatically.

**Solution**

Removed the OpenAI starter dependency because this implementation uses Gemini. Kept the Google GenAI starter.

**What I learned**

Spring Boot auto-configuration creates beans based on the dependencies available on the classpath. Adding multiple AI provider starters can create bean ambiguity when more than one provider supplies the same abstraction.

### Problem: Google GenAI failed with an OkHttp method error

**Observed error**

The runtime reported a missing method:

```text
OkHttpClient$Builder.connectTimeout(java.time.Duration)
```

The dependency tree showed that the Razorpay SDK brought in:

```text
com.squareup.okhttp3:okhttp:3.10.0
```

**Root cause**

Razorpay introduced an older transitive OkHttp version. The Google GenAI SDK expected a newer OkHttp API, so the application compiled but failed at runtime with a linkage error.

**Solution**

Added an explicit compatible OkHttp dependency to the Maven dependencies:

```xml
<dependency>
    <groupId>com.squareup.okhttp3</groupId>
    <artifactId>okhttp</artifactId>
    <version>4.12.0</version>
</dependency>
```

Then rebuilt and restarted the application.

**What I learned**

A successful compile does not guarantee runtime dependency compatibility. Transitive dependencies can introduce older library versions. Use Maven's dependency tree to identify which dependency brings in a conflicting version.

Useful command:

```powershell
.\mvnw.cmd dependency:tree
```

### Problem: Gemini returned 404 for the configured model

**Observed error**

The Gemini API returned a 404 response stating that `models/gemini-2.5-flash` was no longer available to new users and suggested `models/gemini-3.5-flash-lite`.

**Root cause**

The configured model identifier was not available for the API key/account being used.

**Solution**

Updated the configured model name:

```yaml
spring:
  ai:
    google:
      genai:
        chat:
          options:
            model: gemini-3.5-flash-lite
```

Restarted the application and tested the endpoint again.

**What I learned**

An API key can be accepted while a particular model identifier is unavailable. Check the actual provider error and the models available to the API key instead of assuming every 404 is an authentication problem.

## Verification

Tested the endpoint in Swagger:

- Method: `POST`
- URL: `/api/ai/chat`
- Request body:

```json
{
  "question": "What is Spring AI? Explain in simple words."
}
```

**Observed result:** HTTP `200 OK` was returned by the endpoint after the model configuration was updated.

This confirms that the request completed successfully at the HTTP level. The full response content should also be reviewed when validating answer quality.

## Important Engineering Notes

- Keep the AI endpoint behind the existing authentication and authorization rules.
- Do not expose API keys in source code, logs, screenshots, or Git commits.
- Do not use real patient records or other sensitive health information in free-tier AI experiments.
- A system prompt is not an authorization boundary. Tenant isolation and access checks must remain enforced by the backend.
- The current endpoint is a basic question-to-model call. It is not yet a RAG implementation and does not ground answers in MedCore documents.

## Current Result

The basic Gemini chat integration is implemented in the MedCore backend and the Swagger request returned HTTP `200 OK`.

Next engineering work can build on this foundation with controlled prompts, structured responses, error handling, and eventually retrieval-augmented generation (RAG).
