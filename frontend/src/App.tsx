import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#f97316";
const ABI = [
  { name:"createOrder", type:"function", stateMutability:"payable", inputs:[{name:"ask",type:"uint256"}], outputs:[{type:"uint256"}] },
  { name:"fillOrder", type:"function", stateMutability:"payable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"cancelOrder", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"orders", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{type:"address"},{type:"uint256"},{type:"uint256"},{type:"bool"},{type:"uint256"}] },
  { name:"totalOrders", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14},
};
function OrderCard({id,address:addr}:{id:bigint;address?:string}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"orders",args:[id]});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  if(!data)return null;
  const [maker,amount,ask,active]=data as [string,bigint,bigint,boolean,bigint];
  if(!active)return null;
  const isOwner=maker.toLowerCase()===addr?.toLowerCase();
  return(<div style={s.card}>
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
      <span style={{fontWeight:700}}>🔄 Order #{id.toString()}</span>
      <span style={{fontSize:11,color:"#64748b"}}>{maker.slice(0,12)}...</span>
    </div>
    <div style={{fontSize:13,marginBottom:10}}>Offer: <span style={{color:ACCENT,fontWeight:700}}>{formatEther(amount)} ETH</span> → Ask: <span style={{color:"#4ade80",fontWeight:700}}>{formatEther(ask)} ETH</span></div>
    {isOwner
      ?<button style={{background:"#f87171",color:"#000",border:"none",borderRadius:8,padding:"6px 14px",fontWeight:700,cursor:"pointer",fontSize:12,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"cancelOrder",args:[id]})}>Cancel</button>
      :<button style={{...s.btn,fontSize:12,padding:"6px 14px",opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"fillOrder",args:[id],value:ask})}>Fill ({formatEther(ask)} ETH)</button>
    }
  </div>);
}
export default function App(){
  const {isConnected,address}=useAccount();
  const [tab,setTab]=useState<"orders"|"create">("orders");
  const [offer,setOffer]=useState("0.01");
  const [ask,setAsk]=useState("0.01");
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalOrders"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  const allIds=total?Array.from({length:Number(total)},(_,i)=>BigInt(i)):[];
  return(<div style={s.page}>
    <div style={s.header}><div><div style={s.title}>🔄 YieldSwap</div><div style={{fontSize:13,color:"#64748b"}}>P2P ETH swap orders • {total?.toString()??0} orders</div></div><ConnectButton/></div>
    {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to trade</div>:(
    <><div style={s.tabs}>
      <button style={s.tab(tab==="orders")} onClick={()=>setTab("orders")}>Open Orders</button>
      <button style={s.tab(tab==="create")} onClick={()=>setTab("create")}>Create Order</button>
    </div>
    {tab==="orders"&&<div>{allIds.length?[...allIds].reverse().map(id=><OrderCard key={id.toString()} id={id} address={address}/>):<div style={{color:"#64748b",padding:20}}>No orders yet</div>}</div>}
    {tab==="create"&&<div style={s.card}>
      <div style={{fontWeight:700,marginBottom:16}}>Create Swap Order</div>
      <label style={s.label}>You Offer (ETH)</label><input type="number" style={s.input} value={offer} onChange={e=>setOffer(e.target.value)} step="0.001"/>
      <label style={s.label}>You Ask (ETH)</label><input type="number" style={s.input} value={ask} onChange={e=>setAsk(e.target.value)} step="0.001"/>
      <button style={{...s.btn,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"createOrder",args:[parseEther(ask||"0")],value:parseEther(offer||"0")})}>
        {isPending||isLoading?"Creating...":"Create Order 🔄"}
      </button>
    </div>}
    </>)}
  </div>);
}