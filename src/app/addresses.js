// Where the customer wants the order delivered. Typed by hand or taken from the
// device location; either way it lands in the addresses table, and the home
// header reads the default row.

import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import AreaPicker from '../components/AreaPicker';
import Button from '../components/Button';
import Field from '../components/Field';
import Screen from '../components/Screen';
import { Card, ErrorNote, Txt } from '../components/ui';
import Icon from '../components/Icon';
import { deleteAddress, getAddresses, getAreas, saveAddress } from '../lib/api';
import { useAuth } from '../lib/auth';
import { COLORS, RADIUS, SPACE } from '../lib/constants';

export default function AddressesScreen() {
  const { profile } = useAuth();

  const [rows, setRows] = useState([]);
  const [areas, setAreas] = useState([]);
  const [label, setLabel] = useState('البيت');
  const [areaId, setAreaId] = useState('');
  const [text, setText] = useState('');
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const [addresses, areaRows] = await Promise.all([getAddresses(profile.id), getAreas()]);
      setRows(addresses || []);
      setAreas(areaRows || []);
    } catch (caught) {
      setError(caught.message);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const useMyLocation = async () => {
    setError('');
    setNote('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError('من غير إذن الموقع، اكتب العنوان بإيدك');
        return;
      }
      const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ lat: fix.coords.latitude, lng: fix.coords.longitude });

      // The nearest area we actually have, so the delivery fee has something to
      // stand on. No invented area when nothing is close.
      let nearest = null;
      let nearestDistance = Infinity;
      for (const area of areas) {
        if (area.lat == null || area.lng == null) continue;
        const dLat = Number(area.lat) - fix.coords.latitude;
        const dLng = Number(area.lng) - fix.coords.longitude;
        const distance = Math.sqrt(dLat * dLat + dLng * dLng);
        if (distance < nearestDistance) {
          nearest = area;
          nearestDistance = distance;
        }
      }
      if (nearest) setAreaId(nearest.id);

      let written = '';
      try {
        const [place] = await Location.reverseGeocodeAsync({
          latitude: fix.coords.latitude,
          longitude: fix.coords.longitude,
        });
        if (place) {
          written = [place.street, place.district, place.city].filter(Boolean).join('، ');
        }
      } catch {
        written = '';
      }
      if (!written) {
        written = nearest ? `قريب من ${nearest.name}` : '';
      }
      if (written) setText(written);
      setNote(
        written
          ? 'خدنا موقعك، راجع العنوان وعدّله لو محتاج'
          : 'خدنا إحداثياتك، اكتب اسم الشارع فوق',
      );
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نقرا موقعك دلوقتي'));
    }
  };

  const save = async () => {
    setError('');
    if (text.trim().length < 5) {
      setError('اكتب عنوان واضح، الشارع وعلامة قريبة');
      return;
    }
    if (!areaId) {
      setError('اختار المنطقة');
      return;
    }
    setBusy(true);
    try {
      await saveAddress({
        userId: profile.id,
        label: label.trim() || 'البيت',
        areaId,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        addressText: text.trim(),
        isDefault: rows.length === 0,
      });
      setText('');
      setCoords(null);
      setNote('العنوان اتحفظ');
      await load();
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نحفظ العنوان'));
    } finally {
      setBusy(false);
    }
  };

  const makeDefault = async (row) => {
    setBusy(true);
    try {
      await Promise.all(
        rows.map((item) =>
          saveAddress({
            id: item.id,
            userId: profile.id,
            label: item.label,
            areaId: item.area_id,
            lat: item.lat,
            lng: item.lng,
            addressText: item.address_text,
            notes: item.notes,
            isDefault: item.id === row.id,
          }),
        ),
      );
      await load();
    } catch (caught) {
      setError(String(caught?.message || 'مش عارفين نغيّر العنوان الافتراضي'));
    } finally {
      setBusy(false);
    }
  };

  const remove = (row) => {
    Alert.alert('تحذف العنوان؟', row.address_text, [
      { text: 'رجوع', style: 'cancel' },
      {
        text: 'احذفه',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAddress(row.id);
            await load();
          } catch (caught) {
            setError(String(caught?.message || 'مش عارفين نحذف العنوان'));
          }
        },
      },
    ]);
  };

  return (
    <Screen title="عناوين التوصيل" back>
      {rows.length ? (
        <View style={{ gap: SPACE.sm, marginBottom: SPACE.lg }}>
          {rows.map((row) => (
            <Pressable
              key={row.id}
              onPress={() => makeDefault(row)}
              style={[styles.row, row.is_default && styles.rowDefault]}
              testID={`address-${row.id}`}
            >
              <Icon
                name="location-sharp"
                size={17}
                color={row.is_default ? COLORS.orange : COLORS.muted}
              />
              <View style={{ flex: 1 }}>
                <Txt size={13} weight="semi">
                  {row.label}
                  {row.is_default ? ' — الافتراضي' : ''}
                </Txt>
                <Txt size={12} color={COLORS.muted} numberOfLines={2}>
                  {row.address_text}
                </Txt>
                {row.areas?.name ? (
                  <Txt size={11} color={COLORS.faint}>
                    {row.areas.name}
                  </Txt>
                ) : null}
              </View>
              <Pressable onPress={() => remove(row)} hitSlop={10} testID={`delete-address-${row.id}`}>
                <Icon name="trash-outline" size={16} color={COLORS.danger} />
              </Pressable>
            </Pressable>
          ))}
        </View>
      ) : (
        <Card>
          <Txt size={14} weight="semi">
            لسه مفيش عنوان محفوظ
          </Txt>
          <Txt size={12} color={COLORS.muted} style={{ marginTop: SPACE.xs }}>
            حط عنوانك مرة واحدة، وهنستخدمه في كل طلب.
          </Txt>
        </Card>
      )}

      <Txt size={16} weight="bold" style={{ marginBottom: SPACE.sm }}>
        عنوان جديد
      </Txt>

      <Button
        label="استخدم موقعي"
        variant="outline"
        onPress={useMyLocation}
        style={{ marginBottom: SPACE.md }}
      />

      <Field label="اسم العنوان" value={label} onChangeText={setLabel} placeholder="البيت / الشغل" />
      <AreaPicker label="المنطقة" areas={areas} value={areaId} onChange={setAreaId} />
      <Field
        label="العنوان"
        value={text}
        onChangeText={setText}
        placeholder="الشارع، رقم العمارة، علامة قريبة"
        multiline
      />

      <ErrorNote message={error} />
      {note ? (
        <Txt size={12} color={COLORS.ok} style={{ marginTop: SPACE.sm }}>
          {note}
        </Txt>
      ) : null}

      <Button label="احفظ العنوان" onPress={save} loading={busy} style={{ marginTop: SPACE.md }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  rowDefault: { borderColor: COLORS.orange },
});
