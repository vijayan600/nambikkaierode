export function customerEmail(name: string) {
 const username=name.trim().toLowerCase();
 if (!/^[a-z0-9_]{3,30}$/.test(username)) throw new Error('Choose a username with 3–30 letters, numbers or underscores.');
 return username+'@customers.nambikkai.invalid';
}
export const emptyAddress = () => ({name:'',line1:'',city:'',state:'',postal_code:'',country:'India',phone:''});
export type DeliveryAddress = ReturnType<typeof emptyAddress>;
