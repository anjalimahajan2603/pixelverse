package com.pixelverse.config;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

/**
 * Accepts either a Neon/Supabase style DATABASE_URL
 * (postgresql://user:password@host/database?sslmode=require) or a plain JDBC URL.
 * When DATABASE_URL is absent, Spring Boot's standard datasource properties are used.
 */
@Configuration
@ConditionalOnProperty(name = "DATABASE_URL")
public class DataSourceConfig {

    @Bean
    public DataSource dataSource(Environment env) {
        String raw = env.getProperty("DATABASE_URL", "").trim();
        String username = env.getProperty("DB_USERNAME", env.getProperty("DATABASE_USER", ""));
        String password = env.getProperty("DB_PASSWORD", env.getProperty("DATABASE_PASSWORD", ""));
        String jdbcUrl = raw;

        if (raw.startsWith("postgres://") || raw.startsWith("postgresql://")) {
            URI uri = URI.create(raw);
            String userInfo = uri.getUserInfo();
            if (userInfo != null && !userInfo.isBlank()) {
                int split = userInfo.indexOf(':');
                if (split > 0) {
                    username = decode(userInfo.substring(0, split));
                    password = decode(userInfo.substring(split + 1));
                } else {
                    username = decode(userInfo);
                }
            }
            StringBuilder url = new StringBuilder("jdbc:postgresql://")
                    .append(uri.getHost());
            if (uri.getPort() > 0) {
                url.append(':').append(uri.getPort());
            }
            url.append(uri.getPath() == null ? "" : uri.getPath());
            if (uri.getQuery() != null && !uri.getQuery().isBlank()) {
                url.append('?').append(uri.getQuery());
            }
            jdbcUrl = url.toString();
        }

        HikariDataSource dataSource = new HikariDataSource();
        dataSource.setJdbcUrl(jdbcUrl);
        dataSource.setDriverClassName("org.postgresql.Driver");
        if (!username.isBlank()) {
            dataSource.setUsername(username);
        }
        if (!password.isBlank()) {
            dataSource.setPassword(password);
        }
        dataSource.setMaximumPoolSize(5);
        dataSource.setPoolName("pixelverse-pool");
        return dataSource;
    }

    private String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }
}
