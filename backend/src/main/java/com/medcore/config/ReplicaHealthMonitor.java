package com.medcore.config;

import org.springframework.stereotype.Component;
import org.springframework.context.annotation.Profile;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Scheduled;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

import java.sql.PreparedStatement;
import java.sql.ResultSet;

@Component
@Profile("replication")
public class ReplicaHealthMonitor {

    private static final Logger log =
            LoggerFactory.getLogger(ReplicaHealthMonitor.class);

    private final DataSource replicaDataSource;

    private volatile boolean replicaHealthy = false;
    
    private final DataSource primaryDataSource;

    private static final long MAX_LAG_BYTES = 1024 * 1024;

    public ReplicaHealthMonitor(
            @Qualifier("replicaDataSource") DataSource replicaDataSource,
            @Qualifier("primaryDataSource") DataSource primaryDataSource) {

        this.replicaDataSource = replicaDataSource;
        this.primaryDataSource = primaryDataSource;
    }

    @Scheduled(fixedDelay = 5000)
    public void checkHealth() {

        boolean healthy;

        try (Connection connection = replicaDataSource.getConnection()) {
        	healthy = connection.isValid(1)
        	        && isReplicationLagAcceptable();
        } catch (SQLException e) {
            healthy = false;
        }

        if (replicaHealthy != healthy) {
            log.info("Replica health changed: {}",
                    healthy ? "UP" : "DOWN");
        }

        replicaHealthy = healthy;
    }

    public boolean isReplicaHealthy() {
        return replicaHealthy;
    }
    
    private boolean isReplicationLagAcceptable() {

        String sql = """
            SELECT pg_wal_lsn_diff(
                pg_current_wal_lsn(), replay_lsn
            ) AS lag_bytes
            FROM pg_stat_replication
            WHERE state = 'streaming'
            """;

        try (Connection connection = primaryDataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setQueryTimeout(2);

            try (ResultSet rs = statement.executeQuery()) {

                if (rs.next()) {
                    long lagBytes = rs.getLong("lag_bytes");

                    if (rs.wasNull()) {
                        return false;
                    }

                    if (lagBytes > MAX_LAG_BYTES) {
                        log.warn("Replica lag too high: {} bytes", lagBytes);
                        return false;
                    }

                    return true;
                }
            }

        } catch (SQLException e) {
            log.warn("Unable to check replication lag");
        }

        return false;
    }
}