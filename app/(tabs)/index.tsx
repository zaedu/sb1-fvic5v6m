import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Clock, RotateCcw, Calendar } from 'lucide-react-native';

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

export default function TimeTracker() {
  const [weekData, setWeekData] = useState<WeekData>({});
  const [showPicker, setShowPicker] = useState<{
    day: string;
    type: 'start' | 'end';
  } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const savedData = await AsyncStorage.getItem(STORAGE_KEY);
      if (savedData) {
        const parsed = JSON.parse(savedData);
        // Convert string dates back to Date objects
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

  const saveData = async (data: WeekData) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving data:', error);
    }
  };

  const updateTime = (day: string, type: 'start' | 'end', time: Date) => {
    const newWeekData = {
      ...weekData,
      [day]: {
        ...weekData[day],
        [type === 'start' ? 'startTime' : 'endTime']: time,
      },
    };
    setWeekData(newWeekData);
    saveData(newWeekData);
  };

  const calculateDailyHours = (day: string): number => {
    const dayData = weekData[day];
    if (!dayData?.startTime || !dayData?.endTime) return 0;
    
    const diff = dayData.endTime.getTime() - dayData.startTime.getTime();
    return diff / (1000 * 60 * 60); // Convert to hours
  };

  const calculateWeeklyTotal = (): number => {
    return DAYS_OF_WEEK.reduce((total, day) => {
      return total + calculateDailyHours(day);
    }, 0);
  };

  const resetWeek = () => {
    Alert.alert(
      'Reset Week',
      'Are you sure you want to reset all time entries for this week?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setWeekData({});
            saveData({});
          },
        },
      ]
    );
  };

  const formatTime = (date: Date | null): string => {
    if (!date) return '--:--';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatHours = (hours: number): string => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (event.type === 'dismissed') {
      setShowPicker(null);
      return;
    }

    if (selectedTime && showPicker) {
      updateTime(showPicker.day, showPicker.type, selectedTime);
      setShowPicker(null);
    }
  };

  const weeklyTotal = calculateWeeklyTotal();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Clock size={28} color="#2563EB" />
          <Text style={styles.headerTitle}>Time Tracker</Text>
        </View>
        <TouchableOpacity style={styles.resetButton} onPress={resetWeek}>
          <RotateCcw size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.weekContainer}>
          {DAYS_OF_WEEK.map((day) => {
            const dayData = weekData[day] || { startTime: null, endTime: null };
            const dailyHours = calculateDailyHours(day);
            
            return (
              <View key={day} style={styles.dayCard}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayName}>{day}</Text>
                  {dailyHours > 0 && (
                    <Text style={styles.dailyTotal}>{formatHours(dailyHours)}</Text>
                  )}
                </View>

                <View style={styles.timeRow}>
                  <View style={styles.timeItem}>
                    <Text style={styles.timeLabel}>Start</Text>
                    <TouchableOpacity
                      style={[
                        styles.timeButton,
                        dayData.startTime && styles.timeButtonActive,
                      ]}
                      onPress={() => setShowPicker({ day, type: 'start' })}
                    >
                      <Text
                        style={[
                          styles.timeText,
                          dayData.startTime && styles.timeTextActive,
                        ]}
                      >
                        {formatTime(dayData.startTime)}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.timeItem}>
                    <Text style={styles.timeLabel}>End</Text>
                    <TouchableOpacity
                      style={[
                        styles.timeButton,
                        dayData.endTime && styles.timeButtonActive,
                      ]}
                      onPress={() => setShowPicker({ day, type: 'end' })}
                    >
                      <Text
                        style={[
                          styles.timeText,
                          dayData.endTime && styles.timeTextActive,
                        ]}
                      >
                        {formatTime(dayData.endTime)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.totalCard}>
          <View style={styles.totalHeader}>
            <Calendar size={24} color="#10B981" />
            <Text style={styles.totalTitle}>Weekly Total</Text>
          </View>
          <Text style={styles.totalHours}>{formatHours(weeklyTotal)}</Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min((weeklyTotal / 30) * 100, 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {weeklyTotal.toFixed(1)} / 30 hours
          </Text>
        </View>
      </ScrollView>

      {showPicker && (
        <DateTimePicker
          value={new Date()}
          mode="time"
          is24Hour={false}
          onChange={handleTimeChange}
        />
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginLeft: 12,
  },
  resetButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  scrollView: {
    flex: 1,
  },
  weekContainer: {
    padding: 20,
  },
  dayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dayName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  dailyTotal: {
    fontSize: 14,
    fontWeight: '500',
    color: '#10B981',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeItem: {
    flex: 1,
    marginHorizontal: 4,
  },
  timeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
    textAlign: 'center',
  },
  timeButton: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  timeButtonActive: {
    backgroundColor: '#EBF4FF',
    borderColor: '#2563EB',
  },
  timeText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  timeTextActive: {
    color: '#2563EB',
  },
  totalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    margin: 20,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 6.27,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  totalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginLeft: 12,
  },
  totalHours: {
    fontSize: 36,
    fontWeight: '800',
    color: '#10B981',
    textAlign: 'center',
    marginBottom: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
});