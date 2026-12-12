package com.medcore.backend.ai;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.stereotype.Service;

@Service
public class EmbeddingService {

    private final EmbeddingModel embeddingModel;

    public EmbeddingService(EmbeddingModel embeddingModel) {
        this.embeddingModel = embeddingModel;
    }

    public float[] generateEmbedding(String text) {
        return embeddingModel.embed(text);
    }
    
    public double compareSimilarity(String text1, String text2) {

        float[] vector1 = generateEmbedding(text1);
        float[] vector2 = generateEmbedding(text2);

        return cosineSimilarity(vector1, vector2);
    }

    private double cosineSimilarity(float[] a, float[] b) {

        if (a.length != b.length) {
            throw new IllegalArgumentException(
                    "Vector dimensions must match");
        }

        double dotProduct = 0;
        double normA = 0;
        double normB = 0;

        for (int i = 0; i < a.length; i++) {
            dotProduct += (double) a[i] * b[i];
            normA += (double) a[i] * a[i];
            normB += (double) b[i] * b[i];
        }

        if (normA == 0 || normB == 0) {
            throw new IllegalArgumentException("Zero vector");
        }

        return dotProduct /
                (Math.sqrt(normA) * Math.sqrt(normB));
    }
}
