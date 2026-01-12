import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
} from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Ionicons';
import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';
import { Formik } from 'formik';
import * as Yup from 'yup';

// ✅ Yup schema – only title is required
const TaskSchema = Yup.object().shape({
  title: Yup.string().trim().required('Task title is required'),
  description: Yup.string().nullable(),
  notes: Yup.string().nullable(),
  priority: Yup.string()
    .oneOf(['high', 'medium', 'low'])
    .required(),
  dueDate: Yup.number().nullable(), // optional
});

export default function CreateTaskScreen({ navigation }) {
  const [showPickerIOS, setShowPickerIOS] = useState(false);

  const formatDateLabel = (dueDate) => {
    if (!dueDate) return 'Select date';
    const d = new Date(dueDate);
    return d.toLocaleDateString();
  };

  const handleSave = async (values, { setSubmitting, resetForm }) => {
    try {
      const uid = auth().currentUser?.uid;
      if (!uid) return;

      const ref = dbRoot().child(`tasks/${uid}`).push();
      const now = Date.now();

      await ref.set({
        title: values.title.trim(),
        description: (values.description || '').trim(),
        notes: (values.notes || '').trim(),
        priority: values.priority,
        dueDate: values.dueDate || null,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        userId: uid,
      });

      resetForm();
      navigation.goBack();
    } catch (e) {
      console.warn('Create task error', e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Formik
        initialValues={{
          title: '',
          description: '',
          notes: '',
          priority: 'medium',
          dueDate: null,
        }}
        validationSchema={TaskSchema}
        onSubmit={handleSave}
        validateOnChange
        validateOnBlur
      >
        {({
          values,
          errors,
          touched,
          handleChange,
          handleBlur,
          handleSubmit,
          setFieldValue,
          setFieldTouched,
          isSubmitting,
        }) => {
          const canSave =
            values.title.trim().length > 0 &&
            !isSubmitting &&
            !errors.title;

          // ✅ LIVE VALIDATION: onChange me hi touched set karein
          const handleTitleChange = (text) => {
            if (!touched.title) {
              setFieldTouched('title', true, false);
            }
            handleChange('title')(text);
          };

          // ✅ Open picker depending on platform
          const openDatePicker = () => {
            if (Platform.OS === 'android') {
              DateTimePickerAndroid.open({
                value: values.dueDate
                  ? new Date(values.dueDate)
                  : new Date(),
                mode: 'date',
                is24Hour: false,
                onChange: (event, selectedDate) => {
                  if (event?.type === 'set' && selectedDate) {
                    setFieldValue('dueDate', selectedDate.getTime());
                  }
                },
              });
            } else {
              setShowPickerIOS(true);
            }
          };

          const onChangeDateIOS = (_, selectedDate) => {
            if (selectedDate) {
              setFieldValue('dueDate', selectedDate.getTime());
            }
          };

          return (
            <>
              {/* Header */}
              <View style={styles.headerRow}>
                <TouchableOpacity
                  style={styles.headerIconBtn}
                  onPress={() => navigation.goBack()}
                >
                  <Icon name="chevron-back" size={22} color="#111" />
                </TouchableOpacity>

                <Text style={styles.headerTitle}>Create Task</Text>

                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={!canSave}
                  style={[
                    styles.saveBtn,
                    !canSave && { opacity: 0.3 },
                  ]}
                >
                  <Text style={styles.saveText}>
                    {isSubmitting ? 'Saving...' : 'Save'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Body */}
              <View style={styles.body}>
                {/* Main card */}
                <View style={styles.card}>
                  <Text style={styles.label}>
                    Task Title <Text style={{ color: '#e53935' }}>*</Text>
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      touched.title && errors.title && {
                        borderWidth: 1,
                        borderColor: '#e53935',
                      },
                    ]}
                    placeholder="Add a concise task title"
                    value={values.title}
                    onChangeText={handleTitleChange} // 👈 live validation
                    onBlur={handleBlur('title')}
                  />
                  {touched.title && errors.title && (
                    <Text style={styles.errorText}>{errors.title}</Text>
                  )}

                  <Text style={styles.label}>Description</Text>
                  <TextInput
                    style={[styles.input, styles.multiline]}
                    placeholder="Describe the task in more detail... (optional)"
                    multiline
                    value={values.description}
                    onChangeText={handleChange('description')}
                    onBlur={handleBlur('description')}
                  />
                </View>

                {/* Second card: Due date + Priority */}
                <View style={styles.card}>
                  <Text style={styles.label}>Due Date</Text>
                  <TouchableOpacity
                    style={styles.dateBtn}
                    onPress={openDatePicker}
                  >
                    <Icon name="calendar-outline" size={18} color="#555" />
                    <Text style={styles.dateText}>
                      {formatDateLabel(values.dueDate)}
                    </Text>
                  </TouchableOpacity>

                  {/* iOS inline picker */}
                  {Platform.OS === 'ios' && showPickerIOS && (
                    <View style={{ marginTop: 8 }}>
                      <DateTimePicker
                        value={
                          values.dueDate
                            ? new Date(values.dueDate)
                            : new Date()
                        }
                        mode="date"
                        display="inline"
                        onChange={onChangeDateIOS}
                      />
                      <TouchableOpacity
                        style={styles.iosDoneBtn}
                        onPress={() => setShowPickerIOS(false)}
                      >
                        <Text style={styles.iosDoneText}>Done</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <Text style={[styles.label, { marginTop: 16 }]}>
                    Priority
                  </Text>
                  <View style={styles.priorityRow}>
                    {['high', 'medium', 'low'].map((p) => (
                      <TouchableOpacity
                        key={p}
                        style={[
                          styles.priorityPill,
                          values.priority === p &&
                            styles.prioritySelected,
                        ]}
                        onPress={() => setFieldValue('priority', p)}
                      >
                        <View style={styles.priorityDotWrapper}>
                          <View
                            style={[
                              styles.priorityDot,
                              p === 'high' && {
                                backgroundColor: '#e53935',
                              },
                              p === 'medium' && {
                                backgroundColor: '#ff9800',
                              },
                              p === 'low' && {
                                backgroundColor: '#4caf50',
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.priorityText,
                            values.priority === p &&
                              styles.priorityTextSelected,
                          ]}
                        >
                          {p.charAt(0).toUpperCase() + p.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Notes card */}
                <View style={styles.card}>
                  <Text style={styles.label}>Notes</Text>
                  <TextInput
                    style={[styles.input, styles.multiline]}
                    placeholder="Any extra notes, links, or context (optional)"
                    multiline
                    value={values.notes}
                    onChangeText={handleChange('notes')}
                    onBlur={handleBlur('notes')}
                  />
                </View>
              </View>
            </>
          );
        }}
      </Formik>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f2f7',
    paddingTop: 50,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: '#111',
    marginLeft: 4,
  },
  saveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#111',
  },
  saveText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  body: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  label: {
    fontSize: 12,
    color: '#777',
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#f7f7f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111',
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    marginTop: 4,
    fontSize: 11,
    color: '#e53935',
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7f7f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateText: {
    fontSize: 14,
    color: '#555',
    marginLeft: 8,
  },
  priorityRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  priorityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginRight: 8,
    backgroundColor: '#fafafa',
  },
  prioritySelected: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  priorityDotWrapper: {
    marginRight: 6,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 12,
    color: '#555',
    fontWeight: '600',
  },
  priorityTextSelected: {
    color: '#fff',
  },
  iosDoneBtn: {
    alignSelf: 'flex-end',
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#111',
  },
  iosDoneText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
