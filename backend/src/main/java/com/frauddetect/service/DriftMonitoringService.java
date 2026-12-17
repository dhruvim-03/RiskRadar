package com.frauddetect.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.frauddetect.dto.response.DriftMetricResponse;
import com.frauddetect.entity.DriftMetric;
import com.frauddetect.entity.Transaction;
import com.frauddetect.repository.DriftMetricRepository;
import com.frauddetect.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DriftMonitoringService {
    private static final Logger log = LoggerFactory.getLogger(DriftMonitoringService.class);
    private final DriftMetricRepository driftMetricRepository;
    private final TransactionRepository transactionRepository;
    private final ObjectMapper objectMapper;
    private final MlClient mlClient;

    @Value("${app.drift.psi-threshold:0.20}")
    private double psiThreshold;
    @Value("${app.drift.window-days:7}")
    private int windowDays;
    @Value("${app.drift.min-sample-size:100}")
    private int minimumSampleSize;
    @Value("${app.drift.top-features:10}")
    private int topFeatures;
    @Value("${app.drift.demo-seed-enabled:false}")
    private boolean demoSeedEnabled;

    @Scheduled(cron = "${app.drift.cron:0 0 */4 * * *}")
    @Transactional
    public void runScheduledDriftCheck() {
        log.info("Starting scheduled PSI drift monitoring check");
        computeAndSaveDriftMetrics();
    }

    @Transactional
    public List<DriftMetricResponse> computeAndSaveDriftMetrics() {
        Instant now = Instant.now();
        Instant windowStart = now.minus(Duration.ofDays(windowDays));
        List<Transaction> windowTransactions = transactionRepository.findTransactionsInWindow(windowStart, now);
        if (windowTransactions.isEmpty()) return getDriftMetrics(null);

        Map<String, Object> modelInfo;
        try {
            modelInfo = mlClient.getModelInfo();
        } catch (RuntimeException exception) {
            log.warn("Drift calculation skipped because active model metadata is unavailable");
            return getDriftMetrics(null);
        }

        List<String> features = selectFeatures(modelInfo);
        Map<String, List<Double>> references = mapOfDeciles(modelInfo.get("reference_distribution"));
        List<DriftMetric> calculated = new ArrayList<>();
        for (String feature : features) {
            List<Double> cutoffs = references.get(feature);
            if (cutoffs == null || cutoffs.isEmpty()) continue;
            List<Double> values = new ArrayList<>();
            for (Transaction transaction : windowTransactions) {
                Double value = extractValue(feature, transaction);
                if (value != null && Double.isFinite(value)) values.add(value);
            }

            boolean insufficient = values.size() < minimumSampleSize;
            Double psi = insufficient ? null : computePsi(values, cutoffs);
            DriftMetric metric = DriftMetric.builder()
                    .featureName(feature)
                    .windowStart(windowStart)
                    .windowEnd(now)
                    .sampleCount(values.size())
                    .insufficientData(insufficient)
                    .driftScore(psi == null ? null : BigDecimal.valueOf(psi).setScale(5, RoundingMode.HALF_UP))
                    .thresholdBreached(psi != null && psi >= psiThreshold)
                    .psiThreshold(BigDecimal.valueOf(psiThreshold).setScale(5, RoundingMode.HALF_UP))
                    .isDemo(false)
                    .build();
            calculated.add(driftMetricRepository.save(metric));
        }
        return calculated.stream().map(this::toResponse).toList();
    }

    private List<String> selectFeatures(Map<String, Object> info) {
        List<String> names = stringList(info.get("features"));
        Map<String, Double> importances = doubleMap(info.get("feature_importances"));
        Map<String, List<Double>> references = mapOfDeciles(info.get("reference_distribution"));
        return names.stream().filter(references::containsKey)
                .sorted(Comparator.<String>comparingDouble(name -> importances.getOrDefault(name, 0.0)).reversed()
                        .thenComparing(Comparator.comparingDouble((String name) -> spread(references.get(name))).reversed()))
                .limit(Math.max(1, topFeatures)).toList();
    }

    private double spread(List<Double> cutoffs) {
        return cutoffs.size() < 2 ? 0 : Math.pow(cutoffs.get(cutoffs.size() - 1) - cutoffs.get(0), 2);
    }

    private List<String> stringList(Object value) {
        if (!(value instanceof Collection<?> collection)) return List.of();
        return collection.stream().filter(String.class::isInstance).map(String.class::cast).toList();
    }

    private Map<String, Double> doubleMap(Object value) {
        if (!(value instanceof Map<?, ?> raw)) return Map.of();
        Map<String, Double> result = new HashMap<>();
        raw.forEach((key, item) -> {
            Double number = toDouble(item);
            if (key instanceof String name && number != null) result.put(name, number);
        });
        return result;
    }

    private Map<String, List<Double>> mapOfDeciles(Object value) {
        if (!(value instanceof Map<?, ?> raw)) return Map.of();
        Map<String, List<Double>> result = new HashMap<>();
        raw.forEach((key, item) -> {
            if (!(key instanceof String name) || !(item instanceof Collection<?> collection)) return;
            List<Double> cutoffs = collection.stream().map(this::toDouble).filter(Objects::nonNull).sorted().toList();
            if (!cutoffs.isEmpty()) result.put(name, cutoffs);
        });
        return result;
    }

    private Double extractValue(String feature, Transaction transaction) {
        Map<String, Object> raw = Map.of();
        if (transaction.getRawFeatures() != null && !transaction.getRawFeatures().isBlank()) {
            try {
                raw = objectMapper.readValue(transaction.getRawFeatures(), new TypeReference<>() {});
            } catch (Exception ignored) { return null; }
        }
        Object value = raw.get(feature);
        if (value == null) value = raw.get(feature.toUpperCase(Locale.ROOT));
        if (value == null && "amount_log".equals(feature) && transaction.getAmount() != null)
            return Math.log1p(Math.max(0.0, transaction.getAmount().doubleValue()));
        if (value == null && "hour_of_day".equals(feature) && transaction.getTransactionTime() != null)
            return (double) transaction.getTransactionTime().atZone(ZoneOffset.UTC).getHour();
        return toDouble(value);
    }

    private Double toDouble(Object value) {
        if (value instanceof Number number) return number.doubleValue();
        if (value instanceof String string) {
            try { return Double.parseDouble(string); } catch (NumberFormatException ignored) { return null; }
        }
        return null;
    }

    /** PSI against training-time decile cutoffs with epsilon smoothing for empty bins. */
    public double computePsi(List<Double> actualValues, List<Double> binCutoffs) {
        if (actualValues.isEmpty() || binCutoffs.isEmpty()) return 0.0;
        int[] actualCounts = new int[binCutoffs.size() + 1];
        for (double value : actualValues) {
            int bin = 0;
            while (bin < binCutoffs.size() && value > binCutoffs.get(bin)) bin++;
            actualCounts[bin]++;
        }
        double expected = 1.0 / actualCounts.length;
        double epsilon = 0.0001;
        double psi = 0.0;
        for (int count : actualCounts) {
            double actual = (double) count / actualValues.size();
            double adjusted = actual == 0 ? epsilon : actual;
            psi += (adjusted - expected) * Math.log(adjusted / expected);
        }
        return Math.max(0.0, psi);
    }

    @Transactional(readOnly = true)
    public List<DriftMetricResponse> getDriftMetrics(String featureName) {
        List<DriftMetric> metrics = featureName != null && !featureName.isBlank()
                ? driftMetricRepository.findByFeatureNameOrderByWindowStartAsc(featureName)
                : driftMetricRepository.findAllByOrderByWindowStartAsc();
        return metrics.stream().map(this::toResponse).toList();
    }

    private DriftMetricResponse toResponse(DriftMetric metric) {
        return DriftMetricResponse.builder()
                .featureName(metric.getFeatureName())
                .windowStart(metric.getWindowStart())
                .windowEnd(metric.getWindowEnd())
                .driftScore(metric.getDriftScore())
                .thresholdBreached(Boolean.TRUE.equals(metric.getThresholdBreached()))
                .sampleCount(metric.getSampleCount())
                .minimumSampleSize(minimumSampleSize)
                .insufficientData(Boolean.TRUE.equals(metric.getInsufficientData()))
                .isDemo(Boolean.TRUE.equals(metric.getIsDemo()))
                .threshold(metric.getPsiThreshold())
                .build();
    }

    @jakarta.annotation.PostConstruct
    @Transactional
    public void seedDemoDriftIfEnabled() {
        if (!demoSeedEnabled || driftMetricRepository.count() > 0) return;
        Map<String, Object> info;
        try { info = mlClient.getModelInfo(); }
        catch (RuntimeException exception) { log.warn("Opt-in drift demo seed skipped; model service is unavailable"); return; }
        List<String> features = selectFeatures(info).stream().limit(3).toList();
        Instant now = Instant.now();
        for (int index = 0; index < features.size(); index++) {
            for (int week = 4; week >= 0; week--) {
                double psi = 0.02 + (index + 1) * (week + 1) * 0.012;
                Instant end = now.minus(Duration.ofDays(week * 7L));
                driftMetricRepository.save(DriftMetric.builder()
                        .featureName(features.get(index)).windowStart(end.minus(Duration.ofDays(7))).windowEnd(end)
                        .sampleCount(minimumSampleSize).driftScore(BigDecimal.valueOf(psi).setScale(5, RoundingMode.HALF_UP))
                        .thresholdBreached(psi >= psiThreshold).psiThreshold(BigDecimal.valueOf(psiThreshold))
                        .isDemo(true).insufficientData(false).build());
            }
        }
    }
}
