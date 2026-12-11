import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, Alert, ActivityIndicator, Keyboard, StatusBar
} from 'react-native';

import { getNotes, saveNotes } from './StorageService';
import NoteItem from './NoteItem';
import styles from './styles';

export default function App() {
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [searchText, setSearchText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const saved = await getNotes();
      setNotes(Array.isArray(saved) ? saved : []);
    } catch (error) {
      Alert.alert('Error', 'Could not load saved notes.');
    } finally {
      setLoading(false);
    }
  };

  const persistNotes = async (updated) => {
    await saveNotes(updated);
    setNotes(updated);
  };

  const handleSaveNote = async () => {
    const text = noteText.trim();

    if (!text) {
      Alert.alert('Empty Note', 'Please enter a note.');
      return;
    }

    const now = new Date().toISOString();

    const updated = editingId
      ? notes.map(note =>
          note.id === editingId
            ? { ...note, text, updatedAt: now }
            : note
        )
      : [{
          id: `${Date.now()}`,
          text,
          createdAt: now,
          updatedAt: now,
          pinned: false
        }, ...notes];

    try {
      await persistNotes(updated);
      setNoteText('');
      setEditingId(null);
      Keyboard.dismiss();
    } catch {
      Alert.alert('Error', 'Could not save note.');
    }
  };

  const handleEditNote = (note) => {
    setNoteText(note.text);
    setEditingId(note.id);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setNoteText('');
    Keyboard.dismiss();
  };

  const handleDeleteNote = (id) => {
    Alert.alert(
      'Delete Note?',
      'This note will be permanently removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const updated = notes.filter(note => note.id !== id);
              await persistNotes(updated);

              if (editingId === id) cancelEdit();
            } catch {
              Alert.alert('Error', 'Could not delete note.');
            }
          }
        }
      ]
    );
  };

  const togglePin = async (id) => {
    const updated = notes.map(note =>
      note.id === id
        ? { ...note, pinned: !note.pinned }
        : note
    );

    try {
      await persistNotes(updated);
    } catch {
      Alert.alert('Error', 'Could not update note.');
    }
  };

  const visibleNotes = useMemo(() =>
    notes
      .filter(note =>
        note.text.toLowerCase().includes(searchText.trim().toLowerCase())
      )
      .sort((a, b) =>
        Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
        new Date(b.updatedAt || b.createdAt || 0) -
        new Date(a.updatedAt || a.createdAt || 0)
      ),
    [notes, searchText]
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Loading your notes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FF" />

      <View style={styles.headerRow}>
        <View>
          <Text style={styles.eyebrow}>YOUR PERSONAL SPACE</Text>
          <Text style={styles.title}>My Notes ✨</Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countNumber}>{notes.length}</Text>
          <Text style={styles.countLabel}>NOTES</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>
        Keep your thoughts organized, all in one place.
      </Text>

      <View style={styles.composer}>
        <Text style={styles.sectionLabel}>
          {editingId ? 'EDIT YOUR NOTE' : 'WRITE SOMETHING'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="What's on your mind?"
          placeholderTextColor="#94A3B8"
          value={noteText}
          onChangeText={setNoteText}
          multiline
          textAlignVertical="top"
        />

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveNote}
          >
            <Text style={styles.buttonText}>
              {editingId ? '✓ Update Note' : '+ Add Note'}
            </Text>
          </TouchableOpacity>

          {editingId && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={cancelEdit}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Your collection</Text>
        <Text style={styles.resultText}>
          {visibleNotes.length} shown
        </Text>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search your notes..."
          placeholderTextColor="#94A3B8"
          value={searchText}
          onChangeText={setSearchText}
        />
      </View>

      {visibleNotes.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>
            {searchText ? '⌕' : '📝'}
          </Text>
          <Text style={styles.emptyTitle}>
            {searchText ? 'No matching notes' : 'Nothing here yet'}
          </Text>
          <Text style={styles.emptyText}>
            {searchText
              ? 'Try another search word.'
              : 'Add your first note above.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={visibleNotes}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.notesList}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <NoteItem
              note={item}
              onEdit={() => handleEditNote(item)}
              onDelete={() => handleDeleteNote(item.id)}
              onTogglePin={() => togglePin(item.id)}
            />
          )}
        />
      )}

      <Text style={styles.footer}>
        Your notes are stored on this device.
      </Text>
    </View>
  );
}
