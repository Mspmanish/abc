// src/screens/TaskListScreen.js
import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';
import TaskCard from '../components/TaskCard';

export default function TaskListScreen({ navigation }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // actual filters
  const [priority, setPriority] = useState('all');
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState('dueDateAsc');
  const [searchQuery, setSearchQuery] = useState('');

  // modal temp filters
  const [tempPriority, setTempPriority] = useState(priority);
  const [tempStatus, setTempStatus] = useState(status);
  const [tempSortBy, setTempSortBy] = useState(sortBy);

  const [filterVisible, setFilterVisible] = useState(false);

  const currentUid = auth().currentUser?.uid || null;

  useEffect(() => {
    // sab users ke tasks read karo
    const ref = dbRoot().child('tasks');
    const listener = ref.on('value', (snap) => {
      const rootData = snap.val() || {};
      const collected = [];

      Object.keys(rootData).forEach((userId) => {
        const userTasks = rootData[userId] || {};
        Object.keys(userTasks).forEach((taskId) => {
          collected.push({
            id: taskId,
            ...userTasks[taskId],
            ownerId: userId,
          });
        });
      });

      setTasks(collected);
      setLoading(false);
    });

    return () => ref.off('value', listener);
  }, []);

  const filteredSortedTasks = useMemo(() => {
    let list = [...tasks];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((t) => {
        const title = (t.title || '').toLowerCase();
        const desc = (t.description || '').toLowerCase();
        return title.includes(q) || desc.includes(q);
      });
    }

    if (priority !== 'all') {
      list = list.filter((t) => t.priority === priority);
    }
    if (status !== 'all') {
      list = list.filter((t) => t.status === status);
    }

    list.sort((a, b) => {
      const titleA = (a.title || '').toLowerCase();
      const titleB = (b.title || '').toLowerCase();
      const pVal = (p) => (p === 'high' ? 3 : p === 'medium' ? 2 : 1);

      switch (sortBy) {
        case 'dueDateAsc':
          return (a.dueDate || 0) - (b.dueDate || 0);
        case 'dueDateDesc':
          return (b.dueDate || 0) - (a.dueDate || 0);
        case 'priorityDesc':
          return pVal(b.priority) - pVal(a.priority);
        case 'titleDesc':
          return titleB.localeCompare(titleA);
        case 'titleAsc':
        default:
          return titleA.localeCompare(titleB);
      }
    });

    return list;
  }, [tasks, priority, status, sortBy, searchQuery]);

  const onToggleStatus = (task) => {
    const ownerId = task.ownerId || task.userId || currentUid;
    if (!ownerId) return;

    const newStatus =
      task.status === 'completed' ? 'pending' : 'completed';

    dbRoot()
      .child(`tasks/${ownerId}/${task.id}`)
      .update({ status: newStatus, updatedAt: Date.now() });
  };

  const onDeleteTask = (task) => {
    const ownerId = task.ownerId || task.userId || currentUid;
    if (!ownerId) return;
    dbRoot().child(`tasks/${ownerId}/${task.id}`).remove();
  };

  const renderItem = ({ item }) => {
    const ownerId = item.ownerId || item.userId || currentUid;
    const isMine = !!currentUid && ownerId === currentUid;

    return (
      <TaskCard
        task={item}
        isMine={isMine}
        onPress={() =>
          navigation.navigate('TaskDetails', {
            taskId: item.id,
            ownerId,
          })
        }
        onToggleStatus={isMine ? () => onToggleStatus(item) : undefined}
        onEdit={
          isMine
            ? () => navigation.navigate('EditTask', { taskId: item.id })
            : undefined
        }
        onDelete={isMine ? () => onDeleteTask(item) : undefined}
      />
    );
  };

  const openFilterModal = () => {
    setTempPriority(priority);
    setTempStatus(status);
    setTempSortBy(sortBy);
    setFilterVisible(true);
  };

  const clearTempFilters = () => {
    setTempPriority('all');
    setTempStatus('all');
    setTempSortBy('dueDateAsc');
  };

  const applyFilters = () => {
    setPriority(tempPriority);
    setStatus(tempStatus);
    setSortBy(tempSortBy);
    setFilterVisible(false);
  };

  const FilterChip = ({ label, active, onPress }) => (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>All Tasks</Text>
          <Text style={styles.subTitle}>View everyone&apos;s tasks</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconBtn} onPress={openFilterModal}>
            <Icon name="filter-outline" size={20} color="#111" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('CreateTask')}
          >
            <Icon name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search bar */}
      <View style={styles.searchCard}>
        <Icon name="search-outline" size={18} color="#999" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by title or description"
          placeholderTextColor="#aaa"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Icon name="close-circle" size={18} color="#bbb" />
          </TouchableOpacity>
        )}
      </View>

      {/* Summary */}
      <View style={styles.summaryRow}>
        <Text style={styles.summaryText}>
          Showing {filteredSortedTasks.length} of {tasks.length} tasks • All
          users
        </Text>
      </View>

      {/* List */}
      <FlatList
        data={filteredSortedTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => {}} />
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyState}>
              <Icon
                name="checkbox-outline"
                size={40}
                color="#ddd"
                style={{ marginBottom: 8 }}
              />
              <Text style={styles.emptyTitle}>No tasks yet</Text>
              <Text style={styles.emptyText}>
                Tap the + button to create your first task.
              </Text>
            </View>
          )
        }
      />

      {/* Bottom sheet filters */}
      <Modal
        transparent
        visible={filterVisible}
        animationType="fade"
        statusBarTranslucent={true}   // 👈 important
        onRequestClose={() => setFilterVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Filters & Sort</Text>
              <TouchableOpacity onPress={() => setFilterVisible(false)}>
                <Icon name="close-outline" size={24} color="#111" />
              </TouchableOpacity>
            </View>

            {/* Priority */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Priority</Text>
              <View style={styles.chipRow}>
                <FilterChip
                  label="All"
                  active={tempPriority === 'all'}
                  onPress={() => setTempPriority('all')}
                />
                <FilterChip
                  label="High"
                  active={tempPriority === 'high'}
                  onPress={() => setTempPriority('high')}
                />
                <FilterChip
                  label="Medium"
                  active={tempPriority === 'medium'}
                  onPress={() => setTempPriority('medium')}
                />
                <FilterChip
                  label="Low"
                  active={tempPriority === 'low'}
                  onPress={() => setTempPriority('low')}
                />
              </View>
            </View>

            {/* Status */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Status</Text>
              <View style={styles.chipRow}>
                <FilterChip
                  label="All"
                  active={tempStatus === 'all'}
                  onPress={() => setTempStatus('all')}
                />
                <FilterChip
                  label="Pending"
                  active={tempStatus === 'pending'}
                  onPress={() => setTempStatus('pending')}
                />
                <FilterChip
                  label="Completed"
                  active={tempStatus === 'completed'}
                  onPress={() => setTempStatus('completed')}
                />
              </View>
            </View>

            {/* Sort */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Sort By</Text>
              <View style={styles.chipRow}>
                <FilterChip
                  label="Due date ↑"
                  active={tempSortBy === 'dueDateAsc'}
                  onPress={() => setTempSortBy('dueDateAsc')}
                />
                <FilterChip
                  label="Due date ↓"
                  active={tempSortBy === 'dueDateDesc'}
                  onPress={() => setTempSortBy('dueDateDesc')}
                />
              </View>
              <View style={styles.chipRow}>
                <FilterChip
                  label="Priority (High → Low)"
                  active={tempSortBy === 'priorityDesc'}
                  onPress={() => setTempSortBy('priorityDesc')}
                />
              </View>
              <View style={styles.chipRow}>
                <FilterChip
                  label="Title A–Z"
                  active={tempSortBy === 'titleAsc'}
                  onPress={() => setTempSortBy('titleAsc')}
                />
                <FilterChip
                  label="Title Z–A"
                  active={tempSortBy === 'titleDesc'}
                  onPress={() => setTempSortBy('titleDesc')}
                />
              </View>
            </View>

            {/* Footer */}
            <View style={styles.modalFooterRow}>
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={clearTempFilters}
              >
                <Text style={styles.clearBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                <Text style={styles.applyBtnText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 50,
    backgroundColor: '#f2f2f7',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111',
  },
  subTitle: {
    fontSize: 13,
    color: '#777',
    marginTop: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 2,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginHorizontal: 8,
    fontSize: 13,
    color: '#111',
  },
  summaryRow: {
    marginTop: 6,
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 11,
    color: '#888',
  },
  emptyState: {
    marginTop: 60,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  emptyText: {
    marginTop: 6,
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.7)', // 👈 darker so tabs nahi dikhte
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    maxHeight: '55%',
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#ddd',
    marginBottom: 8,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  section: {
    marginTop: 10,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#f3f3f3',
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: '#111',
  },
  chipText: {
    fontSize: 13,
    color: '#444',
  },
  chipTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  modalFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  clearBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  clearBtnText: {
    fontSize: 13,
    color: '#555',
    fontWeight: '500',
  },
  applyBtn: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#111',
  },
  applyBtnText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600',
  },
});
