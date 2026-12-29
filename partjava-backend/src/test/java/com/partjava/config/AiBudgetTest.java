package com.partjava.config;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AiBudgetTest {
    @Test void concurrencyExpiryAndRelease() {
        var w = new AiBudget.Window();
        for (int i=0;i<4;i++) assertTrue(w.apply(0,"id"+i,10,100,false));
        assertFalse(w.apply(1,"busy",1,100,false));
        assertTrue(w.apply(2,"id0",0,100,true));
        assertTrue(w.apply(3,"next",60,100,false));
        w.apply(4,"next",0,100,true);
        assertFalse(w.apply(5,"excess",1,100,false));
        assertTrue(w.apply(260000,"new",100,100,false));
    }
}
