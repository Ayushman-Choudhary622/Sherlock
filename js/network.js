// Real-time 2-Player Multiplayer + Persistent Cloud Save via Supabase (100% Free Tier)
// Falls back gracefully to local browser storage if Supabase keys are not yet configured.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { CONFIG } from './config.js';

export class NetworkManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.supabase = null;
    this.channel = null;
    this.roomCode = null;
    this.playerRole = 'A';
    this.playerName = 'Detective A';
    this.online = false;
    this.lastBroadcast = 0;
  }

  initClient() {
    if (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY) {
      this.supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
      this.online = true;
      return true;
    }
    this.online = false;
    return false;
  }

  async createRoom(roomCode, playerName, initialState) {
    this.roomCode = roomCode.toUpperCase();
    this.playerName = playerName || 'Detective A';
    this.playerRole = 'A';
    this.initClient();

    if (this.online) {
      const { data: existing } = await this.supabase
        .from('sherlock_rooms')
        .select('*')
        .eq('room_code', this.roomCode)
        .maybeSingle();

      if (existing) {
        await this.subscribeRoom();
        return { resumed: true, state: existing.story_state };
      }

      const { error } = await this.supabase
        .from('sherlock_rooms')
        .insert({
          room_code: this.roomCode,
          host_name: this.playerName,
          story_state: initialState
        });

      if (error) throw new Error('Supabase Error: ' + error.message);
      await this.subscribeRoom();
      return { resumed: false, state: initialState };
    } else {
      const saved = localStorage.getItem('sherlock_room_' + this.roomCode);
      if (saved) return { resumed: true, state: JSON.parse(saved) };
      localStorage.setItem('sherlock_room_' + this.roomCode, JSON.stringify(initialState));
      return { resumed: false, state: initialState };
    }
  }

  async joinRoom(roomCode, playerName) {
    this.roomCode = roomCode.toUpperCase();
    this.playerName = playerName || 'Detective B';
    this.playerRole = 'B';
    this.initClient();

    if (this.online) {
      const { data, error } = await this.supabase
        .from('sherlock_rooms')
        .select('*')
        .eq('room_code', this.roomCode)
        .maybeSingle();

      if (error || !data) throw new Error('Room not found. Check Room Code or ask Partner to create it first.');

      await this.supabase
        .from('sherlock_rooms')
        .update({ guest_name: this.playerName, updated_at: new Date().toISOString() })
        .eq('room_code', this.roomCode);

      await this.subscribeRoom();
      return { resumed: true, state: data.story_state };
    } else {
      const saved = localStorage.getItem('sherlock_room_' + this.roomCode);
      if (!saved) throw new Error('Offline mode: Room not found on this device.');
      return { resumed: true, state: JSON.parse(saved) };
    }
  }

  async subscribeRoom() {
    if (!this.online || !this.supabase) return;
    if (this.channel) this.supabase.removeChannel(this.channel);

    this.channel = this.supabase.channel('room_' + this.roomCode, {
      config: { broadcast: { self: false } }
    });

    this.channel
      .on('broadcast', { event: 'player_move' }, ({ payload }) => {
        if (this.cb.onPartnerMove) this.cb.onPartnerMove(payload);
      })
      .on('broadcast', { event: 'chat_msg' }, ({ payload }) => {
        if (this.cb.onChatMessage) this.cb.onChatMessage(payload);
      })
      .on('broadcast', { event: 'state_sync' }, ({ payload }) => {
        if (this.cb.onStateSync) this.cb.onStateSync(payload);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && this.cb.onConnected) {
          this.cb.onConnected(true);
        }
      });
  }

  broadcastMove(pos, rotY, inCar, carId = null) {
    if (!this.channel) return;
    const now = performance.now();
    if (now - this.lastBroadcast < CONFIG.SYNC_RATE_MS) return;
    this.lastBroadcast = now;
    this.channel.send({
      type: 'broadcast',
      event: 'player_move',
      payload: {
        role: this.playerRole,
        name: this.playerName,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        rotY,
        inCar,
        carId
      }
    });
  }

  broadcastChat(msgObj) {
    if (!this.channel) return;
    this.channel.send({ type: 'broadcast', event: 'chat_msg', payload: msgObj });
  }

  broadcastState(storyState) {
    if (!this.channel) return;
    this.channel.send({ type: 'broadcast', event: 'state_sync', payload: storyState });
  }

  async saveProgress(storyState) {
    if (!this.roomCode) return;
    localStorage.setItem('sherlock_room_' + this.roomCode, JSON.stringify(storyState));
    if (this.online && this.supabase) {
      await this.supabase
        .from('sherlock_rooms')
        .update({ story_state: storyState, updated_at: new Date().toISOString() })
        .eq('room_code', this.roomCode);
    }
  }
}
