import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChartBar as BarChart3, TrendingUp, Clock } from 'lucide-react-native';

interface DayTime {
  startTime: Date | null;
  endTime: Date | null;
}

interface WeekData {
  [key: string]: DayTime;
}

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const STORAGE_KEY = '@time_tracker_data';

export default function Statistics() {
  const [weekData, setWeekData] = useState<WeekData>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const savedData = await AsyncStorage.getItem(STORAGE_KEY);
      if (savedData) {
        const parsed = JSON.parse(savedData);
        const converted: WeekData = {};
        Object.keys(parsed).forEach(day => {
          converted[day] = {
            startTime: parsed[day].startTime ? new Date(parsed[day].startTime) : null,
            endTime: parsed[day].endTime ? new Date(parsed[day].endTime) : null,
          };
        });
        setWeekData(converted);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const calculateDailyHours = (day: string): number => {
    const dayData = weekData[day];
    if (!dayData?.startTime || !dayData?.endTime) return 0;
    
    const diff = dayData.endTime.getTime() - dayData.startTime.getTime();
    return diff / (1000 * 60 * 60);
  };

  const calculateWeeklyTotal = (): number => {
    return DAYS_OF_WEEK.reduce((total, day) => {
      return total + calculateDailyHours(day);
    }, 0);
  };

  const getAverageDaily = (): number => {
    const workingDays = DAYS_OF_WEEK.filter(day => calculateDailyHours(day) > 0).length;
    if (workingDays === 0) return 0;
    return calculateWeeklyTotal() / workingDays;
  };

  const formatHours = (hours: number): string => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const weeklyTotal = calculateWeeklyTotal();
  const averageDaily = getAverageDaily();
  const maxDaily = Math.max(...DAYS_OF_WEEK.map(calculateDailyHours));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <BarChart3 size={28} color="#2563EB" />
        <Text style={styles.headerTitle}>Statistics</Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Clock size={24} color="#2563EB" />
            <Text style={styles.statValue}>{formatHours(weeklyTotal)}</Text>
            <Text style={styles.statLabel}>Total This Week</Text>
          </View>

          <View style={styles.statCard}>
            <TrendingUp size={24} color="#10B981" />
            <Text style={styles.statValue}>{formatHours(averageDaily)}</Text>
            <Text style={styles.statLabel}>Daily Average</Text>
          </View>

          <View style={styles.statCard}>
            <BarChart3 size={24} color="#F59E0B" />
            <Text style={styles.statValue}>{formatHours(maxDaily)}</Text>
            <Text style={styles.statLabel}>Longest Day</Text>
          </View>
        </View>

        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Daily Breakdown</Text>
          <View style={styles.chartGrid}>
            {DAYS_OF_WEEK.map((day) => {
              const hours = calculateDailyHours(day);
              const percentage = maxDaily > 0 ? (hours / maxDaily) * 100 : 0;
              
              return (
                <View key={day} style={styles.chartItem}>
                  <View style={styles.barContainer}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${Math.max(percentage, 5)}%`,
                          backgroundColor: hours > 0 ? '#2563EB' : '#E5E7EB',
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.dayLabel}>{day.slice(0, 3)}</Text>
                  <Text style={styles.hoursLabel}>
                    {hours > 0 ? formatHours(hours) : '--'}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.progressContainer}>
          <Text style={styles.progressTitle}>Weekly Progress</Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min((weeklyTotal / 30) * 100, 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {weeklyTotal.toFixed(1)} / 30 hours ({((weeklyTotal / 30) * 100).toFixed(1)}%)
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginLeft: 12,
  },
  scrollView: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginVertical: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  chartContainer: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    marginTop: 0,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 20,
  },
  chartGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 200,
  },
  chartItem: {
    flex: 1,
    alignItems: 'center',
  },
  barContainer: {
    height: 140,
    width: 24,
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 4,
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  hoursLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  progressContainer: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    marginTop: 0,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  progressBar: {
    height: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
});