import ghidra.app.script.GhidraScript; import ghidra.app.cmd.function.*; import ghidra.program.model.address.*; import ghidra.program.model.listing.*; import ghidra.program.model.pcode.*; import ghidra.program.model.symbol.*; import java.nio.file.*; import java.util.*;
public class Switches extends GhidraScript { public void run() throws Exception { int ok=0;
  for (String l: Files.readAllLines(Paths.get(getScriptArgs()[0]))) { String[] p=l.trim().split(" "); Address j=toAddr(p[0]); Instruction in=getInstructionAt(j); if(in==null){disassemble(j); in=getInstructionAt(j);} if(in==null){println("noinstr "+p[0]);continue;}
    for (Reference r: in.getReferencesFrom()) if(r.getReferenceType().isFlow()) currentProgram.getReferenceManager().delete(r);
    ArrayList<Address> t=new ArrayList<>(); for(int i=1;i<p.length;i++){ Address a=toAddr(p[i]); t.add(a);
      if(getInstructionAt(a)==null){ clearListing(a,a.add(1)); disassemble(a);} in.addOperandReference(0,a,RefType.COMPUTED_JUMP,SourceType.USER_DEFINED);
      Function g=getFunctionAt(a); if(g!=null) removeFunction(g); }
    Function f=getFunctionContaining(j); if(f==null){println("nofunc "+p[0]);continue;}
    CreateFunctionCmd.fixupFunctionBody(currentProgram,f,monitor);
    LinkedHashSet<Address> u=new LinkedHashSet<>(t); new JumpTable(j,new ArrayList<>(u),true,0).writeOverride(f); ok++; }
  println("switch overrides "+ok); } }
