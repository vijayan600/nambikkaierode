import { createContext, useContext } from 'react';
import type { Trip, Place } from '../types';
export const emptyTrip = (): Trip => ({ stops: [], startId: '', finalId: '', date: new Date().toLocaleDateString('en-CA'), departure: '10:00', arriveBy: '' });
export const TripContext = createContext<{ ready?:boolean; trip: Trip; setTrip: (trip: Trip) => void; add: (place: Place) => void; notice: string }>({ trip: emptyTrip(), setTrip: () => {}, add: () => {}, notice: '' });
export const useItinerary = () => useContext(TripContext);
