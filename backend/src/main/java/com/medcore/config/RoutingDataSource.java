package com.medcore.config;

import org.springframework.jdbc.datasource.lookup.AbstractRoutingDataSource;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.sql.Connection;
import java.sql.SQLException;

public class RoutingDataSource extends AbstractRoutingDataSource {

    private static final Logger log =
            LoggerFactory.getLogger(RoutingDataSource.class);
    
    private final ReplicaHealthMonitor replicaHealthMonitor;

    public RoutingDataSource(ReplicaHealthMonitor replicaHealthMonitor) {
        this.replicaHealthMonitor = replicaHealthMonitor;
    }

    @Override
    protected Object determineCurrentLookupKey() {

        boolean readOnly = TransactionSynchronizationManager
                .isCurrentTransactionReadOnly();

        String transactionName = TransactionSynchronizationManager
                .getCurrentTransactionName();

        if (readOnly &&
                "com.medcore.features.doctor.service.impl.DoctorServiceImpl.getAllDoctors"
                        .equals(transactionName)) {

            if (replicaHealthMonitor.isReplicaHealthy()) {
                log.info("Database routing: REPLICA");
                return DataSourceType.REPLICA;
            }

            log.warn("Replica unhealthy. Routing directly to PRIMARY");
            return DataSourceType.PRIMARY;
        }

        log.info("Database routing: PRIMARY");
        return DataSourceType.PRIMARY;
    }
    
    @Override
    public Connection getConnection() throws SQLException {

        Object lookupKey = determineCurrentLookupKey();

        if (DataSourceType.REPLICA.equals(lookupKey)) {

            try {
                return getResolvedDataSources()
                        .get(DataSourceType.REPLICA)
                        .getConnection();

            } catch (SQLException e) {

                log.warn("Replica connection failed. Falling back to PRIMARY");

                return getResolvedDataSources()
                        .get(DataSourceType.PRIMARY)
                        .getConnection();
            }
        }

        return getResolvedDataSources()
                .get(DataSourceType.PRIMARY)
                .getConnection();
    }
}