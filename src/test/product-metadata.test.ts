import {describe,it,expect} from 'vitest';
import {activationLabel,automaticDeliveryMessage,isSteamKey,matchesGenres,steamGenres,validReview} from '../lib/product-metadata';
describe('activation',()=>{
 it('never guarantees unverified Global',()=>expect(activationLabel('Global','unverified')).not.toContain('ใช้ได้ในไทย'));
 it('guarantees explicitly supported Global and ROW',()=>{expect(activationLabel('Global','supported')).toBe('🇹🇭 ใช้ได้ในไทย (Global)');expect(activationLabel('ROW','supported')).toBe('🇹🇭 ใช้ได้ในไทย (ROW)');});
 it('badges only key categories',()=>{expect(isSteamKey({category:'steam-cdkey',productType:'steam_key'})).toBe(true);expect(isSteamKey({category:'windows-key',productType:'steam_key'})).toBe(false);expect(isSteamKey({category:'steam-offline',productType:'steam_offline'})).toBe(false);});
});
describe('automatic delivery',()=>{
 it('delivers Steam account and Steam Guard details for Steam Offline',()=>expect(automaticDeliveryMessage({category:'steam-offline',productType:'steam_offline'})).toBe('รับบัญชี Steam + รหัส Steam Guard อัตโนมัติทันทีหลังชำระ'));
 it('delivers a key for Steam Key products',()=>expect(automaticDeliveryMessage({category:'steam-cdkey',productType:'steam_key'})).toBe('ส่งคีย์อัตโนมัติทันทีหลังชำระ'));
 it('keeps key delivery for software products',()=>expect(automaticDeliveryMessage({category:'windows-key',productType:'steam_key'})).toBe('ส่งคีย์อัตโนมัติทันทีหลังชำระ'));
});
describe('genres',()=>{
 it('allows multiple selected genres using any-match',()=>{expect(matchesGenres(['RPG'],['Action','RPG'])).toBe(true);expect(matchesGenres(['Racing'],['Action','RPG'])).toBe(false);expect(matchesGenres([],[])).toBe(true);});
 it('imports Steam genre/mode IDs independent of language',()=>expect(steamGenres([{id:'1'},{id:'3'}],[{id:2},{id:9},{id:38}])).toEqual(['Action','RPG','Single Player','Co-op']));
});
describe('reviews',()=>{
 it('accepts exactly integer 1 through 5',()=>{for(const n of [1,2,3,4,5])expect(validReview(n,'ดี','ลูกค้า')).toBe(true);for(const n of [0,6,2.5])expect(validReview(n,'ดี','ลูกค้า')).toBe(false);});
 it('requires written review and name',()=>{expect(validReview(5,' ','ลูกค้า')).toBe(false);expect(validReview(5,'ดี',' ')).toBe(false);});
});
